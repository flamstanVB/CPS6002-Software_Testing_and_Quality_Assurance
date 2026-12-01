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

function checkTechnicianProfile(body) {
  const technician = store.load().users.find(
    (user) => user.username === USERS.technician.username
  );

  expect(body.id).toBe(technician.id);
  expect(body.username).toBe(technician.username);
  expect(body.name).toBe(technician.name);
  expect(body.role).toBe("technician");
  expect(body.passwordHash).toBe(undefined);
}

describe("Login input partitions", () => {
  test("valid credentials return the technician's public details", async () => {
    const response = await request(app)
      .post("/api/login")
      .send(USERS.technician)
      .expect(200);

    checkTechnicianProfile(response.body);
  });

  test("accepts a username in a different case", async () => {
    const response = await request(app)
      .post("/api/login")
      .send({
        username: USERS.technician.username.toUpperCase(),
        password: USERS.technician.password,
      })
      .expect(200);

    checkTechnicianProfile(response.body);
  });

  test("a wrong password and an unknown username return the same error", async () => {
    const wrongPassword = await request(app)
      .post("/api/login")
      .send({
        username: USERS.technician.username,
        password: "wrong-password",
      })
      .expect(401);

    const unknownUser = await request(app)
      .post("/api/login")
      .send({
        username: "unknown-test-user",
        password: USERS.technician.password,
      })
      .expect(401);

    expect(wrongPassword.body.error).toBe("Invalid username or password");
    expect(unknownUser.body.error).toBe(wrongPassword.body.error);
  });

  test("rejects an empty username", async () => {
    const response = await request(app)
      .post("/api/login")
      .send({ username: "", password: USERS.technician.password })
      .expect(401);

    expect(response.body.error).toBe("Username and password are required");
  });

  test("rejects an empty password", async () => {
    const response = await request(app)
      .post("/api/login")
      .send({ username: USERS.technician.username, password: "" })
      .expect(401);

    expect(response.body.error).toBe("Username and password are required");
  });

  test("rejects malformed JSON", async () => {
    const response = await request(app)
      .post("/api/login")
      .set("Content-Type", "application/json")
      .send('{"username":')
      .expect(400);

    expect(response.body.error).toBe("Invalid JSON");
  });
});

describe("Session lifecycle", () => {
  test("the same client can access its profile between login and logout", async () => {
    const client = request.agent(app);

    await client.get("/api/me").expect(401);
    await client.post("/api/login").send(USERS.technician).expect(200);

    const profile = await client.get("/api/me").expect(200);
    checkTechnicianProfile(profile.body);

    const logout = await client.post("/api/logout").expect(200);
    expect(logout.body.ok).toBe(true);

    await client.get("/api/me").expect(401);
  });

  test("signing in one client leaves a separate client signed out", async () => {
    const technician = await loginAs(app, "technician");

    await technician.get("/api/me").expect(200);
    await request(app).get("/api/me").expect(401);
  });
});

describe("Role permissions on protected routes", () => {
  test("admin can view the reports summary", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.get("/api/reports/summary").expect(200);

    expect(response.body.totalEquipment).toBe(store.load().equipment.length);
  });

  test("technician can view the reports summary", async () => {
    const technician = await loginAs(app, "technician");
    const response = await technician.get("/api/reports/summary").expect(200);

    expect(response.body.totalEquipment).toBe(store.load().equipment.length);
  });

  test("academic cannot view the reports summary", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.get("/api/reports/summary").expect(403);

    expect(response.body.error).toBe("You do not have permission to do this");
  });

  test("admin can view maintenance tasks", async () => {
    const admin = await loginAs(app, "admin");
    const response = await admin.get("/api/maintenance").expect(200);

    expect(response.body.length).toBe(store.load().maintenance.length);
  });

  test("technician can view maintenance tasks", async () => {
    const technician = await loginAs(app, "technician");
    const response = await technician.get("/api/maintenance").expect(200);

    expect(response.body.length).toBe(store.load().maintenance.length);
  });

  test("academic cannot view maintenance tasks", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.get("/api/maintenance").expect(403);

    expect(response.body.error).toBe("You do not have permission to do this");
  });

  test("a denied maintenance request leaves the saved tasks unchanged", async () => {
    const academic = await loginAs(app, "academic");
    const before = store.load();

    await academic
      .post("/api/maintenance")
      .send({
        equipmentId: before.equipment[0].id,
        task: "Calibrate the equipment",
        technician: USERS.technician.username,
        scheduledDate: "2026-12-02T09:00:00.000Z",
      })
      .expect(403);

    const after = store.load();
    expect(JSON.stringify(after.maintenance)).toBe(
      JSON.stringify(before.maintenance)
    );
  });
});