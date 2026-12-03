const qrcodeTerminal = require("qrcode-terminal");
const QRCode = require("qrcode");
const { useMongoAuthState, clearMongoAuthState, hasSavedLogin } = require("./whatsappAuthStore");
const { sendShopNotice } = require("./emailService");
const Setting = require("../Model/settingModel");
const { toWhatsAppNumber, prettyNumber } = require("./phoneNumbers");

// Who gets the new-order alert: the owners' numbers set in Admin → WhatsApp Bot
const RECIPIENTS_KEY = "whatsappAlertRecipients";
const MAX_RECIPIENTS = 10;

/**
 * The shop's own WhatsApp order bot. It runs inside this backend and is
 * linked to a WhatsApp account the same way WhatsApp Web is (scan a QR code),
 * then messages the shop's WhatsApp Business number (WHATSAPP_PHONE) about
 * every new order.
 *
 * Built on Baileys (https://github.com/WhiskeySockets/Baileys), an open source
 * library. It is not an official WhatsApp API, and WhatsApp can block numbers
 * it thinks are automated. So link a SPARE number as the bot, never the
 * shop's business number: the business number only receives.
 *
 * Setup: set WHATSAPP_BOT_ENABLED=true in backend/.env and restart. Then open
 * Admin → WhatsApp Bot and scan the QR code from the bot phone (WhatsApp >
 * Settings > Linked devices > Link a device). The QR code is also printed in
 * the backend terminal.
 *
 * The login is kept in MongoDB (Services/whatsappAuthStore.js), so restarts
 * and deploys don't need a new scan. If the bot is offline for 10 minutes,
 * the shop is emailed (ADMIN_EMAIL) with what to do.
 *
 * Alerts never hold up or fail an order. If the bot is offline, alerts wait
 * in memory and go out when it reconnects (they're lost if the backend
 * restarts first; the order itself is always saved and emailed).
 */

const MAX_WAITING = 50;
const RECONNECT_MIN_MS = 5 * 1000;
const RECONNECT_MAX_MS = 5 * 60 * 1000;
// Offline this long before the shop is emailed (short blips are normal)
const OUTAGE_ALERT_MS = 10 * 60 * 1000;

const env = (name) => (process.env[name] || "").trim();
const botEnabled = () => /^(true|1|on|yes)$/i.test(env("WHATSAPP_BOT_ENABLED"));
const shopNumber = () => env("WHATSAPP_PHONE").replace(/[^\d]/g, "");
const adminPageUrl = () => `${(env("SITE_URL") || env("SHOP_URL") || "").replace(/\/$/, "")}/admin/whatsapp`;

// Baileys wants a pino-style logger; its own chatter isn't useful here
const quietLogger = {
  level: "silent",
  child() {
    return quietLogger;
  },
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
};

// status: off | connecting | waiting_for_scan | connected | reconnecting | replaced
const state = {
  sock: null,
  connected: false,
  starting: false,
  stopped: false, // another backend took over the login: don't keep reconnecting
  retryMs: RECONNECT_MIN_MS,
  waiting: [],
  status: "off",
  since: new Date(),
  connectedAs: null,
  qr: null,
  lastError: null,
  outageTimer: null,
  outageEmailed: false,
};

const log = (msg) => console.log(`💬 WhatsApp bot: ${msg}`);

function setStatus(status, extra = {}) {
  if (state.status !== status) state.since = new Date();
  state.status = status;
  Object.assign(state, extra);
}

// ---------------------------------------------------------------------------
// Emailing the shop when the bot stays offline
// ---------------------------------------------------------------------------

function watchForOutage() {
  if (state.outageTimer || state.outageEmailed || !botEnabled()) return;
  state.outageTimer = setTimeout(async () => {
    state.outageTimer = null;
    if (state.connected) return;
    const needsScan = state.status === "waiting_for_scan";
    const steps = needsScan
      ? `The bot needs to be linked again. Open ${adminPageUrl()} and scan the QR code from the bot phone (WhatsApp > Settings > Linked devices > Link a device).`
      : `The bot can't reach WhatsApp${state.lastError ? ` (${state.lastError})` : ""}. Open ${adminPageUrl()} to check it and press "Reconnect". If the backend has no internet, it will reconnect by itself once it does.`;
    state.outageEmailed = await sendShopNotice(
      needsScan ? "WhatsApp order alerts need the bot phone linked" : "WhatsApp order alerts are offline",
      `WhatsApp order alerts have not been working for the last ${OUTAGE_ALERT_MS / 60000} minutes.\n\n${steps}\n\nOrders are still saved and emailed as usual; only the WhatsApp alert is missing.${
        state.waiting.length ? `\n\n${state.waiting.length} WhatsApp message(s) are waiting and will be sent once the bot is back.` : ""
      }`
    );
    if (state.outageEmailed) log("emailed the shop that WhatsApp alerts are offline");
  }, OUTAGE_ALERT_MS);
}

function outageOver() {
  clearTimeout(state.outageTimer);
  state.outageTimer = null;
  if (state.outageEmailed) {
    state.outageEmailed = false;
    sendShopNotice("WhatsApp order alerts are working again", `The WhatsApp bot is connected again as +${state.connectedAs}. Order alerts are back on.`);
  }
}

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------

// WhatsApp only accepts recent WhatsApp Web versions, and the one built into
// the library goes out of date (WhatsApp then answers 405 and never sends a
// QR code). So the current version is looked up from WhatsApp before
// connecting, and again after a 405. If the lookup fails, the built-in one is used.
let waVersion = null;
async function currentWaVersion(baileys) {
  if (waVersion) return waVersion;
  try {
    const { version } = await baileys.fetchLatestWaWebVersion();
    if (Array.isArray(version) && version.length === 3) {
      waVersion = version;
      log(`using WhatsApp Web version ${version.join(".")}`);
    }
  } catch (err) {
    log(`couldn't check the current WhatsApp Web version (${err.message}); using the built-in one`);
  }
  return waVersion;
}

function retryLater(message) {
  const wait = state.retryMs;
  state.retryMs = Math.min(state.retryMs * 2, RECONNECT_MAX_MS);
  log(`${message}, retrying in ${Math.round(wait / 1000)}s`);
  setStatus("reconnecting");
  watchForOutage();
  setTimeout(connect, wait);
}

async function connect() {
  if (state.starting || state.stopped || !botEnabled()) return;
  state.starting = true;
  if (state.status !== "reconnecting") setStatus("connecting");
  try {
    // Baileys is published as an ES module only, so it's loaded with import()
    const baileys = await import("@whiskeysockets/baileys");
    const makeWASocket = baileys.makeWASocket || baileys.default;
    const { DisconnectReason, Browsers } = baileys;

    const { state: auth, saveCreds, imported } = await useMongoAuthState(baileys);
    if (imported) log(`moved the saved login into the database (${imported} records)`);
    const version = await currentWaVersion(baileys);
    const sock = makeWASocket({
      auth,
      ...(version ? { version } : {}),
      logger: quietLogger,
      browser: Browsers.ubuntu("Welcome Craft Center Orders"),
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });
    state.sock = sock;

    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
      if (sock !== state.sock) return; // an older connection, already replaced
      if (qr) {
        setStatus("waiting_for_scan", { qr });
        log("waiting for the bot phone to scan the QR code (Admin → WhatsApp Bot, or below)");
        qrcodeTerminal.generate(qr, { small: true });
        watchForOutage();
      }
      if (connection === "open") {
        const own = String(sock.user?.id || "").split(/[:@]/)[0];
        state.connected = true;
        state.retryMs = RECONNECT_MIN_MS;
        setStatus("connected", { connectedAs: own, qr: null, lastError: null });
        log(`connected as ${prettyNumber(own)}`);
        alertRecipients().then((list) => {
          if (!list.length) log("no owner numbers to alert yet: add them in Admin → WhatsApp Bot");
        });
        outageOver();
        sendWaiting();
      }
      if (connection === "close") {
        state.connected = false;
        state.sock = null;
        const code = lastDisconnect?.error?.output?.statusCode;
        state.lastError = code ? `code ${code}` : lastDisconnect?.error?.message || "connection lost";
        // Closed by an admin action, which carries on by itself
        if (sock.closedOnPurpose) return;
        if (code === DisconnectReason.loggedOut) {
          // Unlinked from the phone: forget the login and offer a new QR code
          await clearMongoAuthState();
          log("logged out from the phone. A new QR code is ready in Admin → WhatsApp Bot.");
          setStatus("connecting", { connectedAs: null });
          watchForOutage();
          setTimeout(connect, 2000);
        } else if (code === DisconnectReason.connectionReplaced) {
          state.stopped = true;
          setStatus("replaced");
          log("another backend is using this login, so this one stopped. Run only one, or press Reconnect in the admin panel.");
          watchForOutage();
        } else if (code === DisconnectReason.restartRequired) {
          // Normal right after scanning the QR code
          setTimeout(connect, 0);
        } else if (state.status === "waiting_for_scan") {
          // The QR code expired without a scan: offer a fresh one straight away
          log("QR code expired; showing a new one");
          setTimeout(connect, 3000);
        } else if (code === 405) {
          // WhatsApp refused our WhatsApp Web version: look it up again before retrying
          waVersion = null;
          retryLater("WhatsApp refused the connection (405); checking the current WhatsApp Web version");
        } else {
          retryLater(`connection closed (${code || "network"})`);
        }
      }
    });
  } catch (err) {
    state.lastError = err.message;
    retryLater(`couldn't start: ${err.message}`);
  } finally {
    state.starting = false;
  }
}

// ---------------------------------------------------------------------------
// Sending
// ---------------------------------------------------------------------------

class NotOnWhatsApp extends Error {}

// Sends to a number (digits with country code), after checking it's on WhatsApp
async function deliver(text, number = shopNumber()) {
  // Checks the number is on WhatsApp and gets its exact address
  const [found] = (await state.sock.onWhatsApp(number)) || [];
  if (!found?.exists) throw new NotOnWhatsApp(`+${number} isn't on WhatsApp`);
  await state.sock.sendMessage(found.jid, { text });
}

// Waiting messages: { text, to } (to = customer number; empty = the shop),
// with onResult(status) to record how a customer message went
function queue(item) {
  if (state.waiting.length >= MAX_WAITING) {
    const dropped = state.waiting.shift();
    dropped.onResult?.("failed: too many messages waiting while the bot was offline");
  }
  state.waiting.push(item);
}

async function sendWaiting() {
  while (state.connected && state.waiting.length) {
    const item = state.waiting[0];
    try {
      await deliver(item.text, item.to || shopNumber());
      state.waiting.shift();
      item.onResult?.("sent");
      log(item.to ? "waiting customer message sent" : "order alert sent");
    } catch (err) {
      if (err instanceof NotOnWhatsApp) {
        // Retrying won't help; drop it and carry on with the rest
        state.waiting.shift();
        item.onResult?.("no WhatsApp on this number");
        continue;
      }
      log(`couldn't send a waiting message: ${err.message}`);
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// Owners who get the new-order alert
// ---------------------------------------------------------------------------

/**
 * [{ name, number }] from the admin panel. Before any are saved, the shop
 * number (WHATSAPP_PHONE) is used, unless the bot itself is that number
 * (a message to yourself doesn't notify anyone).
 */
async function alertRecipients() {
  const saved = await Setting.findOne({ key: RECIPIENTS_KEY }).lean().catch(() => null);
  if (Array.isArray(saved?.value)) return saved.value.filter((r) => r.number);
  const shop = shopNumber();
  return shop && shop !== state.connectedAs ? [{ name: "Shop", number: shop }] : [];
}

/** Saves the owners' numbers. Throws a readable error for anything wrong. */
async function saveAlertRecipients(list) {
  if (!Array.isArray(list)) throw new Error("Send a list of numbers");
  if (list.length > MAX_RECIPIENTS) throw new Error(`At most ${MAX_RECIPIENTS} numbers`);
  const seen = new Set();
  const clean = list.map((r, i) => {
    const number = toWhatsAppNumber(r?.number);
    if (!number) throw new Error(`Number ${i + 1} ("${r?.number || ""}") isn't a valid phone number`);
    if (seen.has(number)) throw new Error(`${prettyNumber(number)} is in the list twice`);
    seen.add(number);
    return { name: String(r?.name || "").trim().slice(0, 40), number };
  });
  await Setting.findOneAndUpdate({ key: RECIPIENTS_KEY }, { value: clean }, { upsert: true });
  return clean;
}

// One send per owner; the bot's own number is skipped (no notification)
async function sendToOwners(text, label) {
  const owners = (await alertRecipients()).filter((r) => r.number !== state.connectedAs);
  if (!owners.length) {
    log(`${label} skipped: no owner numbers set (Admin → WhatsApp Bot)`);
    return { sent: false, reason: "no owner numbers" };
  }
  const results = [];
  for (const owner of owners) {
    if (!state.connected) {
      queue({ text, to: owner.number });
      results.push({ ...owner, status: "waiting for the bot" });
      continue;
    }
    try {
      await deliver(text, owner.number);
      results.push({ ...owner, status: "sent" });
    } catch (err) {
      if (err instanceof NotOnWhatsApp) {
        results.push({ ...owner, status: "no WhatsApp on this number" });
      } else {
        queue({ text, to: owner.number });
        results.push({ ...owner, status: "waiting for the bot" });
      }
    }
  }
  const summary = results.map((r) => `${r.name || prettyNumber(r.number)}: ${r.status}`).join(", ");
  log(`${label}: ${summary}`);
  return { sent: results.some((r) => r.status === "sent"), results };
}

/** Sends the new-order alert to every owner, or keeps it until the bot is online. */
async function sendWhatsAppAlert(text) {
  if (!botEnabled()) {
    log("off, alert skipped (set WHATSAPP_BOT_ENABLED=true to turn it on)");
    return { sent: false, reason: "not enabled" };
  }
  return sendToOwners(text, "order alert");
}

/** Admin: a test message to every owner, to check the numbers. */
async function sendTestAlert() {
  if (!botEnabled()) throw new Error("The bot is off. Set WHATSAPP_BOT_ENABLED=true in backend/.env and restart.");
  if (!state.connected) throw new Error("The bot isn't connected right now. Link or reconnect it first.");
  return sendToOwners("✅ Test from Welcome Craft Center: new-order alerts will arrive on this number.", "test alert");
}

// Customers get an order confirmation unless WHATSAPP_CUSTOMER_MESSAGES=false
const customerMessagesOn = () => botEnabled() && !/^(false|0|off|no)$/i.test(env("WHATSAPP_CUSTOMER_MESSAGES"));

/**
 * Sends a message to a customer's WhatsApp (number as digits with country
 * code). Calls onResult(status) once it's known: "sent", "no WhatsApp on this
 * number", "waiting for the bot" (then again when sent), "skipped: ..." or
 * "failed: ...". Never throws.
 */
async function sendCustomerMessage(number, text, onResult = () => {}) {
  if (!customerMessagesOn()) return onResult("skipped: customer messages are off");
  if (!number) return onResult("skipped: no usable phone number");
  if (number === state.connectedAs || number === shopNumber()) return onResult("skipped: the shop's own number");
  if (!state.connected) {
    onResult("waiting for the bot");
    queue({ text, to: number, onResult });
    log(`not connected yet, customer message will be sent when it is (${state.waiting.length} waiting)`);
    return;
  }
  try {
    await deliver(text, number);
    log("customer order message sent");
    onResult("sent");
  } catch (err) {
    if (err instanceof NotOnWhatsApp) return onResult("no WhatsApp on this number");
    log(`customer message failed, will retry on reconnect: ${err.message}`);
    onResult("waiting for the bot");
    queue({ text, to: number, onResult });
  }
}

// ---------------------------------------------------------------------------
// Start, status and admin actions
// ---------------------------------------------------------------------------

/** Starts the bot when the server starts (does nothing unless enabled). */
async function startWhatsAppBot() {
  if (!botEnabled()) {
    log("off (set WHATSAPP_BOT_ENABLED=true in .env to get order alerts on WhatsApp)");
    return;
  }
  if (state.sock || state.starting) return;
  const saved = await hasSavedLogin().catch(() => false);
  log(`starting${saved ? " with the saved login" : ""}...`);
  watchForOutage();
  connect();
}

/** For the admin panel. */
async function getWhatsAppStatus() {
  return {
    enabled: botEnabled(),
    status: botEnabled() ? state.status : "off",
    since: state.since,
    connectedAs: state.connectedAs,
    shopNumber: shopNumber(),
    linkedToShopNumber: Boolean(state.connectedAs && state.connectedAs === shopNumber()),
    recipients: (await alertRecipients()).map((r) => ({ ...r, isBot: r.number === state.connectedAs })),
    maxRecipients: MAX_RECIPIENTS,
    qr: state.status === "waiting_for_scan" && state.qr ? await QRCode.toDataURL(state.qr, { margin: 1, width: 320 }) : null,
    waitingAlerts: state.waiting.length,
    lastError: state.connected ? null : state.lastError,
    savedLogin: await hasSavedLogin().catch(() => false),
  };
}

function closeCurrent() {
  if (!state.sock) return;
  state.sock.closedOnPurpose = true;
  try {
    state.sock.end(undefined);
  } catch {}
  state.sock = null;
  state.connected = false;
}

/** Admin: drop the connection and connect again (keeps the linked phone). */
async function reconnectWhatsApp() {
  if (!botEnabled()) throw new Error("The bot is off. Set WHATSAPP_BOT_ENABLED=true in backend/.env and restart.");
  closeCurrent();
  state.stopped = false;
  state.retryMs = RECONNECT_MIN_MS;
  setStatus("connecting");
  setTimeout(connect, 500);
}

/** Admin: unlink the current phone and show a new QR code, e.g. to use another phone. */
async function unlinkWhatsApp() {
  if (!botEnabled()) throw new Error("The bot is off. Set WHATSAPP_BOT_ENABLED=true in backend/.env and restart.");
  if (state.sock && state.connected) {
    state.sock.closedOnPurpose = true;
    // Also removes it from the phone's Linked devices
    await state.sock.logout().catch(() => {});
  }
  closeCurrent();
  await clearMongoAuthState();
  state.connectedAs = null;
  state.stopped = false;
  state.retryMs = RECONNECT_MIN_MS;
  setStatus("connecting");
  log("unlinked from the admin panel; a new QR code is coming");
  setTimeout(connect, 1000);
}

module.exports = {
  startWhatsAppBot,
  sendWhatsAppAlert,
  sendCustomerMessage,
  getWhatsAppStatus,
  reconnectWhatsApp,
  unlinkWhatsApp,
  saveAlertRecipients,
  sendTestAlert,
  botNumber: () => state.connectedAs,
};
