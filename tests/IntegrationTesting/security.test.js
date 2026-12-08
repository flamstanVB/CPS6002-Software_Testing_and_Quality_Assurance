const request = require("supertest");
const { USERS, setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

let app;
let store;
let dbPath;

beforeEach(() => {
  ({ app, store, dbPath } = setupTestApp());
});

afterEach(() => {
  cleanup(dbPath);
});

describe("Security checks for protected routes and input handling", () => {
  test("a signed-out client cannot read faults or maintenance", async () => {
    await request(app).get("/api/faults").expect(401);
    await request(app).get("/api/maintenance").expect(401);
  });

  test("an academic cannot delete equipment and the saved data stays unchanged", async () => {
    const academic = await loginAs(app, "academic");
    const before = store.load();
    const equipmentId = before.equipment[0].id;

    const response = await academic.delete(`/api/equipment/${equipmentId}`);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("You do not have permission to do this");
    expect(JSON.stringify(store.load())).toBe(JSON.stringify(before));
  });

  test("an academic cannot read the reports summary", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.get("/api/reports/summary");

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("You do not have permission to do this");
  });

  test("a non-string username is rejected and does not start a session", async () => {
    const client = request.agent(app);

    const response = await client.post("/api/login").send({
      username: { value: USERS.academic.username },
      password: USERS.academic.password,
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Username and password are required");
    await client.get("/api/me").expect(401);
  });

  test("an overlong fault description is rejected without changing saved data", async () => {
    const academic = await loginAs(app, "academic");
    const before = store.load();

    const response = await academic.post("/api/faults").send({
      equipmentId: before.equipment[0].id,
      severity: "low",
      description: "a".repeat(501),
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "Description must be between 10 and 500 characters"
    );
    expect(JSON.stringify(store.load())).toBe(JSON.stringify(before));
  });

  test("a fault description containing literal markup is saved and returned unchanged", async () => {
    const academic = await loginAs(app, "academic");
    const description = "<b>Loose power cable</b>";
    const equipmentId = store.load().equipment[0].id;

    const created = await academic
      .post("/api/faults")
      .send({ equipmentId, severity: "low", description })
      .expect(201);

    const saved = store.load().faults.find((fault) => fault.id === created.body.id);
    expect(saved.description).toBe(description);

    const list = await academic.get("/api/faults").expect(200);
    const listed = list.body.find((fault) => fault.id === created.body.id);
    expect(listed.description).toBe(description);
  });
});