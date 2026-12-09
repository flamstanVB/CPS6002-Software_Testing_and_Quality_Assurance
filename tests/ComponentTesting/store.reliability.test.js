const fs = require("fs");
const os = require("os");
const path = require("path");
const { createStore, emptyDb, isValidDb } = require("../../src/store");
const { buildSeed } = require("../../src/seed");

let folder;
let filePath;
let store;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "lab-store-"));
  filePath = path.join(folder, "db.json");
  store = createStore(filePath);
});

afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

describe("Store reliability - loading", () => {
  test("a missing database file loads as an empty database instead of crashing", () => {
    const db = store.load();
    expect(db.equipment.length).toBe(0);
    expect(db.users.length).toBe(0);
  });

  test("a file with broken JSON throws an error instead of returning bad data", () => {
    fs.writeFileSync(filePath, "{ this is not valid json");
    expect(() => store.load()).toThrow();
  });

  test("valid JSON with the wrong structure is reported as corrupted", () => {
    fs.writeFileSync(filePath, JSON.stringify({ equipment: "not a list" }));
    expect(() => store.load()).toThrow("Database file is corrupted");
  });

  test("an empty JSON object is reported as corrupted", () => {
    fs.writeFileSync(filePath, "{}");
    expect(() => store.load()).toThrow("Database file is corrupted");
  });
});

describe("Store reliability - saving", () => {
  test("saved data can be loaded back unchanged", () => {
    store.save(buildSeed(new Date("2026-12-01T09:00:00.000Z")));
    const loaded = store.load();
    expect(loaded.equipment.length).toBe(10);
    expect(loaded.bookings[0].id).toBe("BK-0001");
  });

  test("saving creates the folder if it does not exist", () => {
    const nested = createStore(path.join(folder, "new-folder", "db.json"));
    nested.save(emptyDb());
    expect(fs.existsSync(path.join(folder, "new-folder", "db.json"))).toBe(true);
  });

  test("invalid data is refused and the existing file is left unchanged", () => {
    store.save(buildSeed(new Date("2026-12-01T09:00:00.000Z")));
    expect(() => store.save({ equipment: [] })).toThrow("Refusing to save invalid data");
    expect(store.load().equipment.length).toBe(10);
  });

  test("no temporary file is left behind after a save", () => {
    store.save(emptyDb());
    expect(fs.existsSync(`${filePath}.tmp`)).toBe(false);
  });
});

describe("isValidDb - equivalence classes", () => {
  test("a complete database is valid", () => {
    expect(isValidDb(emptyDb())).toBe(true);
  });

  test("null is invalid", () => {
    expect(isValidDb(null)).toBe(false);
  });

  test("a database missing one collection is invalid", () => {
    const db = emptyDb();
    delete db.faults;
    expect(isValidDb(db)).toBe(false);
  });

  test("a collection that is not a list is invalid", () => {
    const db = emptyDb();
    db.bookings = {};
    expect(isValidDb(db)).toBe(false);
  });
});