// Runs once, when the mongo-data volume is first created (localdb profile).
// Creates the API's own user with access to its database only; the root user
// from MONGO_INITDB_ROOT_* is kept for backups and maintenance.
const dbName = process.env.MONGO_APP_DB || "Welcome_Craft";
const user = process.env.MONGO_APP_USER;
const pwd = process.env.MONGO_APP_PASSWORD;
if (!user || !pwd) throw new Error("MONGO_APP_USER and MONGO_APP_PASSWORD must be set in mongo.env");
db.getSiblingDB(dbName).createUser({ user, pwd, roles: [{ role: "readWrite", db: dbName }] });
print(`Created user ${user} with readWrite on ${dbName}`);
