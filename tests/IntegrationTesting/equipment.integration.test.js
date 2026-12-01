const request = require("supertest");
const { setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

let app;
let store;
let dbPath;

beforeEach(() => {
  ({ app, store, dbPath } = setupTestApp());
});

afterEach(() => {
  cleanup(dbPath);
});

describe("Equipment API - authentication", () => {
  test("not logged in cannot list equipment (401)", async () => {
    const response = await request(app).get("/api/equipment");
    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Not logged in");
  });
});

describe("Equipment API - role permissions (decision table)", () => {
  test("academic can view equipment (200)", async () => {
    const academic = await loginAs(app, "academic");
    expect((await academic.get("/api/equipment")).status).toBe(200);
  });

  test("academic cannot create equipment (403)", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.post("/api/equipment").send({ name: "Fridge", location: "Lab A1" });
    expect(response.status).toBe(403);
    expect(store.load().equipment.length).toBe(10);
  });

  test("technician cannot delete equipment (403)", async () => {
    const technician = await loginAs(app, "technician");
    expect((await technician.delete("/api/equipment/EQ-005")).status).toBe(403);
    expect(store.load().equipment.length).toBe(10);
  });

  test("technician can change equipment status (200)", async () => {
    const technician = await loginAs(app, "technician");
    const response = await technician.patch("/api/equipment/EQ-001/status").send({ status: "under_maintenance" });
    expect(response.status).toBe(200);
  });

  test("academic cannot change equipment status (403)", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.patch("/api/equipment/EQ-001/status").send({ status: "under_maintenance" });
    expect(response.status).toBe(403);
  });
});

describe("Equipment API - create, read, update, delete with persistence", () => {
  test("admin creates equipment (201) and it is saved to the database", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.post("/api/equipment").send({ name: "Microbalance", location: "Lab A2" });
    expect(response.status).toBe(201);
    expect(response.body.id).toBe("EQ-011");
    expect(store.load().equipment.find(e => e.id === "EQ-011").name).toBe("Microbalance");
  });

  test("admin updates equipment and the change is saved", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.put("/api/equipment/EQ-001").send({ location: "Lab B2" });
    expect(response.status).toBe(200);
    expect(store.load().equipment.find(e => e.id === "EQ-001").location).toBe("Lab B2");
  });

  test("admin deletes equipment and it is removed from the database", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.delete("/api/equipment/EQ-005");
    expect(response.status).toBe(200);
    expect(store.load().equipment.find(e => e.id === "EQ-005")).toBe(undefined);
  });

  test("status change is saved", async () => {
    const admin = await loginAs(app, "admin");
    await admin.patch("/api/equipment/EQ-001/status").send({ status: "out_of_service" });
    expect(store.load().equipment.find(e => e.id === "EQ-001").status).toBe("out_of_service");
  });
});

describe("Equipment API - validation and error handling", () => {
  test("invalid name returns 400 with an error message", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.post("/api/equipment").send({ name: "ab", location: "Lab A1" });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Name must be between 3 and 100 characters");
  });

  test("duplicate equipment returns 409", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.post("/api/equipment").send({ name: "Centrifuge", location: "Lab A1" });
    expect(response.status).toBe(409);
  });

  test("unknown equipment ID returns 404", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.get("/api/equipment/EQ-999");
    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Equipment EQ-999 not found");
  });

  test("blocked status change returns 400 and status is unchanged", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.patch("/api/equipment/EQ-006/status").send({ status: "available" });
    expect(response.status).toBe(400);
    expect(store.load().equipment.find(e => e.id === "EQ-006").status).toBe("out_of_service");
  });

  test("deleting equipment with an active booking returns 409", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.delete("/api/equipment/EQ-002");
    expect(response.status).toBe(409);
    expect(store.load().equipment.length).toBe(10);
  });

  test("invalid JSON body returns 400", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.post("/api/equipment").set("Content-Type", "application/json").send("{bad json");
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid JSON");
  });

  test("unknown endpoint returns 404", async () => {
    const admin = await loginAs(app, "admin");
    expect((await admin.get("/api/does-not-exist")).status).toBe(404);
  });
});