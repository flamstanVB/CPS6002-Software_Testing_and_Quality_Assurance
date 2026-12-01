const { NOW, USERS, setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

let app;
let store;
let dbPath;
let equipmentId;

beforeEach(() => {
  ({ app, store, dbPath } = setupTestApp());

  const db = store.load();
  equipmentId = db.equipment[0].id;
  db.equipment[0].status = "out_of_service";
  store.save(db);
});

afterEach(() => {
  cleanup(dbPath);
});

function maintenanceInput(scheduledDate) {
  return {
    equipmentId,
    task: "Replace the power supply",
    technician: USERS.technician.username,
    scheduledDate,
  };
}

describe("Scheduling maintenance", () => {
  test("a technician can schedule a task and the task is saved", async () => {
    const technician = await loginAs(app, "technician");
    const input = maintenanceInput("2026-12-02T09:00:00.000Z");
    const taskCount = store.load().maintenance.length;

    const response = await technician.post("/api/maintenance").send(input);

    expect(response.status).toBe(201);
    expect(response.body.completed).toBe(false);

    const saved = store.load();
    const task = saved.maintenance.find((item) => item.id === response.body.id);

    expect(saved.maintenance.length).toBe(taskCount + 1);
    expect(task.equipmentId).toBe(equipmentId);
    expect(task.task).toBe(input.task);
    expect(task.technician).toBe(input.technician);
    expect(task.scheduledDate).toBe(input.scheduledDate);
    expect(task.completed).toBe(false);
  });

  test("an academic account cannot be assigned as the technician", async () => {
    const technician = await loginAs(app, "technician");
    const input = maintenanceInput("2026-12-02T09:00:00.000Z");
    input.technician = USERS.academic.username;
    const taskCount = store.load().maintenance.length;

    const response = await technician.post("/api/maintenance").send(input);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Assigned user must be an existing technician");
    expect(store.load().maintenance.length).toBe(taskCount);
  });
});

describe("Overdue maintenance boundary", () => {
  test("a task due one millisecond before the current time is overdue", async () => {
    const technician = await loginAs(app, "technician");
    const scheduledDate = new Date(NOW.getTime() - 1).toISOString();

    const created = await technician
      .post("/api/maintenance")
      .send(maintenanceInput(scheduledDate))
      .expect(201);

    const response = await technician.get("/api/maintenance/overdue").expect(200);
    const task = response.body.find((item) => item.id === created.body.id);

    expect(task.id).toBe(created.body.id);
    expect(task.overdue).toBe(true);
    expect(task.daysOverdue).toBe(0);
  });

  test("a task due exactly at the current time is excluded from the overdue list", async () => {
    const technician = await loginAs(app, "technician");

    const created = await technician
      .post("/api/maintenance")
      .send(maintenanceInput(NOW.toISOString()))
      .expect(201);

    const response = await technician.get("/api/maintenance/overdue").expect(200);
    const included = response.body.some((item) => item.id === created.body.id);

    expect(included).toBe(false);
  });
});

describe("Completing maintenance", () => {
  test("completing an overdue task returns equipment to service and clears the overdue entry", async () => {
    const technician = await loginAs(app, "technician");
    const scheduledDate = new Date(NOW.getTime() - 1).toISOString();

    const created = await technician
      .post("/api/maintenance")
      .send(maintenanceInput(scheduledDate))
      .expect(201);

    const taskId = created.body.id;

    await technician
      .patch("/api/equipment/" + equipmentId + "/status")
      .send({ status: "under_maintenance" })
      .expect(200);

    const overdueBefore = await technician.get("/api/maintenance/overdue").expect(200);
    expect(overdueBefore.body.some((item) => item.id === taskId)).toBe(true);

    const completed = await technician
      .patch("/api/maintenance/" + taskId + "/complete")
      .expect(200);

    expect(completed.body.completed).toBe(true);
    expect(completed.body.completedAt).toBe(NOW.toISOString());

    const saved = store.load();
    const task = saved.maintenance.find((item) => item.id === taskId);
    const equipment = saved.equipment.find((item) => item.id === equipmentId);

    expect(task.completed).toBe(true);
    expect(task.completedAt).toBe(NOW.toISOString());
    expect(equipment.status).toBe("available");

    const overdueAfter = await technician.get("/api/maintenance/overdue").expect(200);
    expect(overdueAfter.body.some((item) => item.id === taskId)).toBe(false);
  });

  test("a completed task cannot be completed again", async () => {
    const technician = await loginAs(app, "technician");

    const created = await technician
      .post("/api/maintenance")
      .send(maintenanceInput(NOW.toISOString()))
      .expect(201);

    const taskId = created.body.id;
    const endpoint = "/api/maintenance/" + taskId + "/complete";

    await technician.patch(endpoint).expect(200);

    const response = await technician.patch(endpoint).expect(400);
    expect(response.body.error).toBe("Maintenance task is already completed");

    const saved = store.load().maintenance.find((item) => item.id === taskId);
    expect(saved.completed).toBe(true);
    expect(saved.completedAt).toBe(NOW.toISOString());
  });
});