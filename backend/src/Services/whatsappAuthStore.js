const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

/**
 * Keeps the WhatsApp bot's login in MongoDB instead of a folder, so it
 * survives deploys, restarts and moves to another server.
 *
 * It stores exactly what the library's own folder storage would (one record
 * per file name), in the "whatsappsessions" collection. Treat that collection
 * like a password: anyone with it can send messages as the bot's number.
 */

const COLLECTION = "whatsappsessions";
// Where the login was kept before it moved to the database
const OLD_FOLDER = path.join(__dirname, "..", "..", ".whatsapp-session");

const collection = () => mongoose.connection.collection(COLLECTION);

// A login saved in the old folder is copied in once, so the bot stays linked
async function importOldFolder(BufferJSON) {
  if (!fs.existsSync(path.join(OLD_FOLDER, "creds.json"))) return false;
  if (await collection().findOne({ _id: "creds" })) return false;
  const files = fs.readdirSync(OLD_FOLDER).filter((f) => f.endsWith(".json"));
  const docs = files.map((f) => ({
    _id: f.replace(/\.json$/, ""),
    // Same text the library wrote, so it reads back identically
    data: fs.readFileSync(path.join(OLD_FOLDER, f), "utf-8"),
  }));
  if (docs.length) await collection().insertMany(docs, { ordered: false });
  // Kept as a backup, under a name nothing reads
  fs.renameSync(OLD_FOLDER, `${OLD_FOLDER}-imported-${Date.now()}`);
  return docs.length;
}

/**
 * The library's auth state, read from and written to MongoDB.
 * `baileys` is the imported library (it provides the JSON helpers).
 */
async function useMongoAuthState(baileys) {
  const { BufferJSON, initAuthCreds, proto } = baileys;
  const imported = await importOldFolder(BufferJSON);

  // File names of the folder storage become record ids (":" and "/" made safe)
  const idFor = (name) => name.replace(/\//g, "__").replace(/:/g, "-");

  const read = async (name) => {
    const doc = await collection().findOne({ _id: idFor(name) });
    return doc ? JSON.parse(doc.data, BufferJSON.reviver) : null;
  };
  const write = (name, value) =>
    collection().updateOne({ _id: idFor(name) }, { $set: { data: JSON.stringify(value, BufferJSON.replacer) } }, { upsert: true });
  const remove = (name) => collection().deleteOne({ _id: idFor(name) });

  const creds = (await read("creds")) || initAuthCreds();

  return {
    imported,
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {};
          await Promise.all(
            ids.map(async (id) => {
              let value = await read(`${type}-${id}`);
              if (type === "app-state-sync-key" && value) value = proto.Message.AppStateSyncKeyData.fromObject(value);
              data[id] = value;
            })
          );
          return data;
        },
        set: async (data) => {
          const tasks = [];
          for (const category in data) {
            for (const id in data[category]) {
              const value = data[category][id];
              tasks.push(value ? write(`${category}-${id}`, value) : remove(`${category}-${id}`));
            }
          }
          await Promise.all(tasks);
        },
      },
    },
    saveCreds: () => write("creds", creds),
  };
}

/** Forgets the login (after WhatsApp logs the bot out, or to link another phone). */
const clearMongoAuthState = () => collection().deleteMany({});

/** Whether a login is saved (a linked phone, even if not connected right now). */
const hasSavedLogin = async () => Boolean(await collection().findOne({ _id: "creds" }, { projection: { _id: 1 } }));

module.exports = { useMongoAuthState, clearMongoAuthState, hasSavedLogin, OLD_FOLDER };
