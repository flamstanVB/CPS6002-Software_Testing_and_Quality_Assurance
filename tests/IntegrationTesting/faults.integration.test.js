const { setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

let app;
let store;
let dbPath;
let equipmentId;
let faultCount;

beforeEach(() => {
  ({ app, store, dbPath } = setupTestApp());

  const db = store.load();
  equipmentId = db.equipment[0].id;
  faultCount = db.faults.length;
  db.equipment[0].status = "available";
  store.save(db);
});

afterEach(() => {
  cleanup(dbPath);
});

async function submitHighSeverityFault(client) {
  return client.post("/api/faults").send({
    equipmentId,
    description: "Power supply failed",
    severity: "high",
  });
}

describe("Reporting faults", () => {
  test("an academic can report a high-severity fault and take equipment out of service", async () => {
    const academic = await loginAs(app, "academic");
    const response = await submitHighSeverityFault(academic);

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("open");
    expect(response.body.severity).toBe("high");
    expect(response.body.reportedBy).toBe("academic");

    const saved = store.load();
    const fault = saved.faults.find((item) => item.id === response.body.id);

    expect(saved.faults.length).toBe(faultCount + 1);
    expect(fault.equipmentId).toBe(equipmentId);
    expect(fault.status).toBe("open");
    expect(saved.equipment[0].status).toBe("out_of_service");
  });

  test("rejects a 9-character description without saving a fault or changing equipment status", async () => {
    const academic = await loginAs(app, "academic");

    const response = await academic.post("/api/faults").send({
      equipmentId,
      description: "123456789",
      severity: "high",
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "Description must be between 10 and 500 characters"
    );

    const saved = store.load();

    expect(saved.faults.length).toBe(faultCount);
    expect(saved.equipment[0].status).toBe("available");
  });

  test("accepts a description at the 10-character minimum", async () => {
    const academic = await loginAs(app, "academic");

    const response = await academic.post("/api/faults").send({
      equipmentId,
      description: "1234567890",
      severity: "low",
    });

    expect(response.status).toBe(201);
    expect(response.body.description).toBe("1234567890");
    expect(store.load().faults.length).toBe(faultCount + 1);
  });
});

describe("Resolving and filtering faults", () => {
  test("a technician can resolve an academic's fault and find it in the resolved list", async () => {
    const academic = await loginAs(app, "academic");
    const created = await submitHighSeverityFault(academic);
    expect(created.status).toBe(201);

    const faultId = created.body.id;
    const technician = await loginAs(app, "technician");

    const resolved = await technician
      .patch("/api/faults/" + faultId + "/status")
      .send({ status: "resolved" });

    expect(resolved.status).toBe(200);
    expect(resolved.body.status).toBe("resolved");

    const saved = store.load().faults.find((fault) => fault.id === faultId);
    expect(saved.status).toBe("resolved");

    const resolvedList = await technician.get("/api/faults?status=resolved");
    expect(resolvedList.status).toBe(200);
    expect(resolvedList.body.some((fault) => fault.id === faultId)).toBe(true);

    const openList = await technician.get("/api/faults?status=open");
    expect(openList.status).toBe(200);
    expect(openList.body.some((fault) => fault.id === faultId)).toBe(false);
  });

  test("an academic cannot resolve a fault and the saved fault stays open", async () => {
    const academic = await loginAs(app, "academic");
    const created = await submitHighSeverityFault(academic);
    expect(created.status).toBe(201);

    const faultId = created.body.id;
    const response = await academic
      .patch("/api/faults/" + faultId + "/status")
      .send({ status: "resolved" });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("You do not have permission to do this");

    const saved = store.load().faults.find((fault) => fault.id === faultId);
    expect(saved.status).toBe("open");
  });
});