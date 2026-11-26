const fs = require("fs");
const path = require("path");

const DEFAULT_PATH = path.join(__dirname, "..", "data", "db.json");

function emptyDb() {
  return { users: [], equipment: [], bookings: [], faults: [], maintenance: [] };
}

function isValidDb(db) {
  return (
    db !== null &&
    typeof db === "object" &&
    ["users", "equipment", "bookings", "faults", "maintenance"].every(key => Array.isArray(db[key]))
  );
}

function createStore(filePath = DEFAULT_PATH) {
  function load() {
    if (!fs.existsSync(filePath)) {
      return emptyDb();
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const db = JSON.parse(raw);
    if (!isValidDb(db)) {
      throw new Error("Database file is corrupted");
    }
    return db;
  }

  function save(db) {
    if (!isValidDb(db)) {
      throw new Error("Refusing to save invalid data");
    }
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, filePath);
  }

  return { load, save, filePath };
}

module.exports = { createStore, emptyDb, isValidDb, DEFAULT_PATH };
