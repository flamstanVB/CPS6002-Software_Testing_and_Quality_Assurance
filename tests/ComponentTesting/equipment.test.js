const {
  generateEquipmentId,
  listEquipment,
  getEquipment,
  searchEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  changeStatus
} = require("../../src/equipment");
const { buildSeed } = require("../../src/seed");

const now = new Date("2026-12-01T09:00:00.000Z");

let db;

beforeEach(() => {
  db = buildSeed(now);
});

describe("generateEquipmentId - BVA", () => {
  test("empty list gives EQ-001 (lower boundary)", () => {
    expect(generateEquipmentId([])).toBe("EQ-001");
  });

  test("follows the highest ID even with gaps", () => {
    expect(generateEquipmentId([{ id: "EQ-001" }, { id: "EQ-005" }])).toBe("EQ-006");
  });

  test("EQ-998 gives EQ-999 (max)", () => {
    expect(generateEquipmentId([{ id: "EQ-998" }])).toBe("EQ-999");
  });

  test("EQ-999 throws limit reached (max + 1)", () => {
    expect(() => generateEquipmentId([{ id: "EQ-999" }])).toThrow("limit reached");
  });
});

describe("listEquipment and getEquipment", () => {
  test("lists all 10 seeded items", () => {
    expect(listEquipment(db).length).toBe(10);
  });

  test("list is a copy so changing it does not change the database", () => {
    const list = listEquipment(db);
    list.pop();
    expect(db.equipment.length).toBe(10);
  });

  test("gets an existing item by ID", () => {
    expect(getEquipment(db, "EQ-001").name).toBe("Optical Microscope");
  });

  test("unknown ID throws not found", () => {
    expect(() => getEquipment(db, "EQ-999")).toThrow("Equipment EQ-999 not found");
  });
});

describe("searchEquipment - equivalence classes", () => {
  test("no filters returns everything", () => {
    expect(searchEquipment(db).length).toBe(10);
  });

  test("whitespace-only query returns everything", () => {
    expect(searchEquipment(db, { query: "   " }).length).toBe(10);
  });

  test("search by part of the name, any case", () => {
    const result = searchEquipment(db, { query: "MICRO" });
    expect(result.length).toBe(1);
    expect(result[0].id).toBe("EQ-001");
  });

  test("search by ID", () => {
    expect(searchEquipment(db, { query: "eq-004" })[0].name).toBe("3D Printer");
  });

  test("search by description", () => {
    expect(searchEquipment(db, { query: "thermal cycler" })[0].id).toBe("EQ-009");
  });

  test("filter by status", () => {
    expect(searchEquipment(db, { status: "available" }).length).toBe(7);
  });

  test("filter by location", () => {
    expect(searchEquipment(db, { location: "lab a" }).length).toBe(4);
  });

  test("combined status and location filter", () => {
    const result = searchEquipment(db, { status: "available", location: "Maker Lab" });
    expect(result.length).toBe(1);
    expect(result[0].id).toBe("EQ-010");
  });

  test("no match returns an empty list", () => {
    expect(searchEquipment(db, { query: "zzz" }).length).toBe(0);
  });

  test("item with no description is skipped safely when searching descriptions", () => {
    db.equipment.push({ id: "EQ-011", name: "Fridge", location: "Lab A1", status: "available" });
    const result = searchEquipment(db, { query: "thermal cycler" });
    expect(result.length).toBe(1);
    expect(result[0].id).toBe("EQ-009");
  });
});

describe("createEquipment", () => {
  test("valid input creates item with next ID and available status", () => {
    const item = createEquipment(db, { name: "Microbalance", location: "Lab A2", description: "0.1 mg precision" });
    expect(item.id).toBe("EQ-011");
    expect(item.status).toBe("available");
    expect(db.equipment.length).toBe(11);
  });

  test("description is optional and defaults to empty", () => {
    expect(createEquipment(db, { name: "Microbalance", location: "Lab A2" }).description).toBe("");
  });

  test("same name in the same location is rejected", () => {
    expect(() => createEquipment(db, { name: "Centrifuge", location: "Lab A1" })).toThrow("already exists");
  });

  test("same name in a different case and location is still rejected", () => {
    expect(() => createEquipment(db, { name: "CENTRIFUGE", location: "lab a1" })).toThrow("already exists");
  });

  test("same name in a different location is allowed", () => {
    expect(createEquipment(db, { name: "Centrifuge", location: "Lab B2" }).id).toBe("EQ-011");
  });

  test("invalid input is rejected and nothing is saved", () => {
    expect(() => createEquipment(db, { name: "ab", location: "Lab A1" })).toThrow("Name must be between 3 and 100");
    expect(db.equipment.length).toBe(10);
  });
});

describe("updateEquipment", () => {
  test("updates only the fields given", () => {
    const item = updateEquipment(db, "EQ-001", { location: "Lab B2" });
    expect(item.location).toBe("Lab B2");
    expect(item.name).toBe("Optical Microscope");
  });

  test("unknown ID throws not found", () => {
    expect(() => updateEquipment(db, "EQ-999", { location: "Lab B2" })).toThrow("not found");
  });

  test("invalid value is rejected and the item is unchanged", () => {
    expect(() => updateEquipment(db, "EQ-001", { location: "X" })).toThrow("Location must be between 2 and 50");
    expect(getEquipment(db, "EQ-001").location).toBe("Lab A1");
  });
});

describe("deleteEquipment - decision table (active future booking?)", () => {
  test("no bookings - deleted", () => {
    deleteEquipment(db, "EQ-005", now);
    expect(db.equipment.length).toBe(9);
  });

  test("only a cancelled booking - deleted", () => {
    deleteEquipment(db, "EQ-003", now);
    expect(() => getEquipment(db, "EQ-003")).toThrow("not found");
  });

  test("active future booking - rejected", () => {
    expect(() => deleteEquipment(db, "EQ-002", now)).toThrow("active bookings");
    expect(db.equipment.length).toBe(10);
  });

  test("active booking that has already ended - deleted", () => {
    const later = new Date("2026-12-31T09:00:00.000Z");
    deleteEquipment(db, "EQ-002", later);
    expect(db.equipment.length).toBe(9);
  });

  test("unknown ID throws not found", () => {
    expect(() => deleteEquipment(db, "EQ-999", now)).toThrow("not found");
  });
});

describe("changeStatus", () => {
  test("allowed change updates the status", () => {
    expect(changeStatus(db, "EQ-001", "under_maintenance").status).toBe("under_maintenance");
  });

  test("blocked change throws and status is unchanged", () => {
    expect(() => changeStatus(db, "EQ-006", "available")).toThrow("Cannot change status");
    expect(getEquipment(db, "EQ-006").status).toBe("out_of_service");
  });

  test("unknown ID throws not found", () => {
    expect(() => changeStatus(db, "EQ-999", "available")).toThrow("not found");
  });
});