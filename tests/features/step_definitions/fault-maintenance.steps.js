const { Given, When, Then } = require("@cucumber/cucumber");
const assert = require("assert");
const { NOW } = require("../../IntegrationTesting/helpers/testApp");

Given(/^a piece of equipment is available for the repair workflow$/, function () {
  const equipment = this.store.load().equipment.find(
    (item) => item.status === "available"
  );

  assert.ok(equipment, "Expected available equipment in the test database");
  this.repairEquipmentId = equipment.id;
});

When(/^the academic reports a high-severity fault for that equipment$/, async function () {
  const academic = this.users.academic;

  const response = await academic.post("/api/faults").send({
    equipmentId: this.repairEquipmentId,
    description: "The power supply failed",
    severity: "high",
  });

  assert.strictEqual(response.status, 201);
  this.repairFaultId = response.body.id;
});

Then(/^the saved fault is open and the equipment is out of service$/, function () {
  const db = this.store.load();
  const fault = db.faults.find((item) => item.id === this.repairFaultId);
  const equipment = db.equipment.find(
    (item) => item.id === this.repairEquipmentId
  );

  assert.strictEqual(fault.equipmentId, this.repairEquipmentId);
  assert.strictEqual(fault.reportedBy, "academic");
  assert.strictEqual(fault.status, "open");
  assert.strictEqual(equipment.status, "out_of_service");
});

When(/^the technician schedules maintenance and starts the repair$/, async function () {
  const technician = this.users.tech;

  const scheduled = await technician.post("/api/maintenance").send({
    equipmentId: this.repairEquipmentId,
    task: "Replace the power supply",
    technician: "tech",
    scheduledDate: NOW.toISOString(),
  });

  assert.strictEqual(scheduled.status, 201);
  this.repairTaskId = scheduled.body.id;

  const started = await technician
    .patch(`/api/equipment/${this.repairEquipmentId}/status`)
    .send({ status: "under_maintenance" });

  assert.strictEqual(started.status, 200);
});

Then(/^the saved task is incomplete and the equipment is under maintenance$/, function () {
  const db = this.store.load();
  const task = db.maintenance.find((item) => item.id === this.repairTaskId);
  const equipment = db.equipment.find(
    (item) => item.id === this.repairEquipmentId
  );

  assert.strictEqual(task.equipmentId, this.repairEquipmentId);
  assert.strictEqual(task.technician, "tech");
  assert.strictEqual(task.completed, false);
  assert.strictEqual(equipment.status, "under_maintenance");
});

When(/^the technician completes the repair and resolves the fault$/, async function () {
  const technician = this.users.tech;

  const completed = await technician.patch(
    `/api/maintenance/${this.repairTaskId}/complete`
  );
  assert.strictEqual(completed.status, 200);

  const resolved = await technician
    .patch(`/api/faults/${this.repairFaultId}/status`)
    .send({ status: "resolved" });

  assert.strictEqual(resolved.status, 200);
});

Then(/^the saved task is complete, the fault is resolved, and the equipment is available$/, function () {
  const db = this.store.load();
  const task = db.maintenance.find((item) => item.id === this.repairTaskId);
  const fault = db.faults.find((item) => item.id === this.repairFaultId);
  const equipment = db.equipment.find(
    (item) => item.id === this.repairEquipmentId
  );

  assert.strictEqual(task.completed, true);
  assert.strictEqual(task.completedAt, NOW.toISOString());
  assert.strictEqual(fault.status, "resolved");
  assert.strictEqual(fault.resolvedAt, NOW.toISOString());
  assert.strictEqual(equipment.status, "available");
});