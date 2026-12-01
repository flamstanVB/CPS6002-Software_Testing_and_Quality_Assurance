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

describe("Q2 setup smoke test", () => {
  test("not logged in returns 401", async () => {
    const response = await request(app).get("/api/equipment");
    expect(response.status).toBe(401);
  });

  test("logged in admin can list equipment", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.get("/api/equipment");
    expect(response.status).toBe(200);
    expect(response.body.length).toBe(10);
  });

  test("created equipment is saved to the database file", async () => {
    const admin = await loginAs(app, "admin");
    await admin.post("/api/equipment").send({ name: "Microbalance", location: "Lab A2" }).expect(201);
    expect(store.load().equipment.length).toBe(11);
  });
});