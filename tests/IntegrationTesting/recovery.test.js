const fs = require("fs");
const { setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

const invalidJson = "{ broken json";
let app;
let dbPath;

beforeEach(() => {
  ({ app, dbPath } = setupTestApp());
});

afterEach(() => {
  cleanup(dbPath);
});

describe("Recovery after a corrupted database file", () => {
  test("returns a generic error when the database cannot be read", async () => {
    const admin = await loginAs(app, "admin");
    fs.writeFileSync(dbPath, invalidJson);

    const response = await admin.get("/api/equipment");

    expect(response.status).toBe(500);
    expect(response.body.error).toBe("Something went wrong");
    expect(Object.keys(response.body).length).toBe(1);
  });

  test("serves the seeded equipment again after a test data reset", async () => {
    const admin = await loginAs(app, "admin");
    const before = await admin.get("/api/equipment").expect(200);

    fs.writeFileSync(dbPath, invalidJson);
    await admin.get("/api/equipment").expect(500);

    await admin.post("/api/test/reset").expect(200);
    const recovered = await admin.get("/api/equipment").expect(200);

    expect(recovered.body.length).toBe(before.body.length);
    expect(recovered.body[0].id).toBe(before.body[0].id);
  });

  test("preserves the corrupted file when an equipment write fails", async () => {
    const admin = await loginAs(app, "admin");
    fs.writeFileSync(dbPath, invalidJson);

    const response = await admin.post("/api/equipment").send({
      name: "Microbalance",
      location: "Lab A2",
    });

    expect(response.status).toBe(500);
    expect(fs.readFileSync(dbPath, "utf8")).toBe(invalidJson);
  });
});