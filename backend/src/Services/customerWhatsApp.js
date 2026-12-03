const Order = require("../Model/orderModel");
const { buildSummary } = require("./emailService");
const { sendCustomerMessage, botNumber } = require("./whatsappBot");
const { toWhatsAppNumber } = require("./phoneNumbers");

/**
 * Order confirmation to the customer on WhatsApp, sent by the order bot when
 * an order is placed (alongside the email). Numbers without WhatsApp are
 * skipped. How it went is saved on the orders as whatsappStatus.customer.
 *
 * The message comes from the bot's number, which nobody reads, so it points
 * customers to the shop's own WhatsApp for questions.
 */

const SHOP_NAME = "Welcome Craft Center";
const env = (name) => (process.env[name] || "").trim();
const rs = (n) => `Rs. ${Math.round(Number(n)).toLocaleString("en-US")}`;
const pretty = (digits) => (digits.startsWith("977") ? `+977 ${digits.slice(3)}` : `+${digits}`);

function customerMessage(summary) {
  const c = summary.customer;
  const shopWhatsApp = env("WHATSAPP_PHONE").replace(/[^\d]/g, "");
  // When the bot is the shop's own WhatsApp, customers can simply reply
  const botIsShop = Boolean(shopWhatsApp) && botNumber() === shopWhatsApp;
  const lines = [
    `Namaste ${c.name} 🙏`,
    "",
    `Thank you for your order with *${SHOP_NAME}*.`,
    "",
    `🧾 Order reference: *${summary.refs.join(", ")}*`,
  ];
  for (const item of summary.items) {
    lines.push(`• ${item.title} × ${item.quantity}${item.total != null ? ` — ${rs(item.total)}` : " — price on request"}`);
  }
  lines.push(summary.total != null ? `Estimated total: *${rs(summary.total)}*` : "We'll confirm the final price with you.");
  lines.push(
    "",
    `We'll contact you on ${c.phone} to confirm availability, the final price and delivery. There's nothing to pay yet.`,
    "",
    botIsShop
      ? "Any questions? Just reply to this message."
      : shopWhatsApp
      ? `This is an automatic message. For questions, please message us on WhatsApp at ${pretty(shopWhatsApp)}.`
      : "This is an automatic message. For questions, please contact us through our website."
  );
  return lines.join("\n");
}

/** Sends the confirmation for these saved orders (one per item). Never throws. */
async function sendCustomerOrderWhatsApp(orders, { products } = {}) {
  try {
    if (!orders?.length) return;
    const summary = buildSummary(orders, products);
    const ids = orders.map((o) => o._id);
    const record = (status) =>
      Order.updateMany({ _id: { $in: ids } }, { $set: { whatsappStatus: { customer: status, at: new Date() } } }).catch((err) =>
        console.error("💬 Couldn't record the WhatsApp status:", err.message)
      );
    await sendCustomerMessage(toWhatsAppNumber(summary.customer.phone), customerMessage(summary), (status) => {
      if (status !== "sent" && !status.startsWith("waiting")) console.log(`💬 Customer WhatsApp for ${summary.refs.join(", ")}: ${status}`);
      record(status);
    });
  } catch (err) {
    console.error("💬 Customer WhatsApp failed:", err.message);
  }
}

module.exports = { sendCustomerOrderWhatsApp, toWhatsAppNumber, customerMessage };
