const request = require("supertest");
const { setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

let app;
let dbPath;

beforeEach(() => {
  ({ app, dbPath } = setupTestApp());
});

afterEach(() => {
  cleanup(dbPath);
});

async function getSummary(agent) {
  const response = await agent.get("/api/reports/summary");
  return response.body;
}

describe("Reports API - access", () => {
  test("not logged in cannot view reports (401)", async () => {
    expect((await request(app).get("/api/reports/summary")).status).toBe(401);
  });

  test("academic cannot view reports (403)", async () => {
    const academic = await loginAs(app, "academic");
    expect((await academic.get("/api/reports/summary")).status).toBe(403);
  });

  test("admin gets the correct summary for the seeded data", async () => {
    const admin = await loginAs(app, "admin");
    const summary = await getSummary(admin);
    expect(summary.totalEquipment).toBe(10);
    expect(summary.equipmentByStatus.available).toBe(7);
    expect(summary.availabilityRate).toBe(70);
    expect(summary.totalOpenFaults).toBe(2);
    expect(summary.activeBookings).toBe(2);
    expect(summary.overdueMaintenance).toBe(1);
  });
});

describe("Reports API - summary reflects changes made through other routes", () => {
  test("creating equipment increases the total and availability", async () => {
    const admin = await loginAs(app, "admin");
    await admin.post("/api/equipment").send({ name: "Microbalance", location: "Lab A2" });
    const summary = await getSummary(admin);
    expect(summary.totalEquipment).toBe(11);
    expect(summary.equipmentByStatus.available).toBe(8);
    expect(summary.availabilityRate).toBe(73);
  });

  test("a status change moves equipment between status counts", async () => {
    const technician = await loginAs(app, "technician");
    await technician.patch("/api/equipment/EQ-001/status").send({ status: "under_maintenance" });
    const summary = await getSummary(technician);
    expect(summary.equipmentByStatus.available).toBe(6);
    expect(summary.equipmentByStatus.under_maintenance).toBe(2);
    expect(summary.availabilityRate).toBe(60);
  });

  test("a high-severity fault report shows in open faults and takes equipment out of service", async () => {
    const academic = await loginAs(app, "academic");
    const admin = await loginAs(app, "admin");
    await academic.post("/api/faults").send({ equipmentId: "EQ-001", description: "Sparks coming from the lamp", severity: "high" });
    const summary = await getSummary(admin);
    expect(summary.openFaults.high).toBe(2);
    expect(summary.totalOpenFaults).toBe(3);
    expect(summary.equipmentByStatus.out_of_service).toBe(2);
  });

  test("resolving a fault removes it from open faults", async () => {
    const technician = await loginAs(app, "technician");
    await technician.patch("/api/faults/FT-0001/status").send({ status: "resolved" });
    const summary = await getSummary(technician);
    expect(summary.openFaults.high).toBe(0);
    expect(summary.totalOpenFaults).toBe(1);
  });

  test("a new booking increases active bookings and cancelling it decreases them", async () => {
    const academic = await loginAs(app, "academic");
    const admin = await loginAs(app, "admin");
    const created = await academic.post("/api/bookings").send({ equipmentId: "EQ-003", start: "2026-12-06T10:00:00.000Z", end: "2026-12-06T12:00:00.000Z" });
    expect((await getSummary(admin)).activeBookings).toBe(3);
    await academic.patch(`/api/bookings/${created.body.id}/cancel`);
    expect((await getSummary(admin)).activeBookings).toBe(2);
  });

  test("completing the overdue maintenance task clears the overdue count", async () => {
    const technician = await loginAs(app, "technician");
    await technician.patch("/api/maintenance/MT-0001/complete");
    const summary = await getSummary(technician);
    expect(summary.overdueMaintenance).toBe(0);
    expect(summary.equipmentByStatus.under_maintenance).toBe(0);
  });
});