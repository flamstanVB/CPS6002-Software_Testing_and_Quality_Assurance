const {
  isOverdue,
  daysOverdue,
  scheduleMaintenance,
  completeMaintenance,
} = require("../../src/maintenance");
const { NotFoundError, ValidationError } = require("../../src/errors");

const now = new Date("2026-12-03T10:00:00.000Z");
const input = {
  equipmentId: "EQ-001",
  scheduledDate: "2026-12-01T11:00:00+01:00",
  task: "  Calibrate microscope ",
  technician: " test-tech ",
};

function database() {
  return {
    equipment: [{ id: "EQ-001", status: "under_maintenance" }],
    users: [
      { username: "test-tech", role: "technician" },
      { username: "test-admin", role: "admin" },
    ],
    maintenance: [],
  };
}

describe("isOverdue", () => {
  test.each([
    [null, false],
    [{ completed: true, scheduledDate: "2026-12-01T10:00:00Z" }, false],
    [{ completed: false, scheduledDate: "2026-12-03T09:59:59.999Z" }, true],
    [{ completed: false, scheduledDate: "2026-12-03T10:00:00.000Z" }, false],
    [{ completed: false, scheduledDate: "2026-12-03T10:00:00.001Z" }, false],
  ])("checks whether %p is overdue", (task, expected) => {
    expect(isOverdue(task, now)).toBe(expected);
  });
});

describe("daysOverdue", () => {
  test.each([
    ["2026-12-03T10:00:00.001Z", false, 0],
    ["2026-12-02T10:00:00.001Z", false, 0],
    ["2026-12-02T10:00:00.000Z", false, 1],
    ["2026-12-01T09:00:00.000Z", false, 2],
    ["2026-12-01T09:00:00.000Z", true, 0],
  ])("counts full overdue days for %s with completed=%p", (scheduledDate, completed, expected) => {
    expect(daysOverdue({ scheduledDate, completed }, now)).toBe(expected);
  });
});

describe("scheduleMaintenance", () => {
  test("creates an incomplete task for an existing technician", () => {
    const db = database();
    const task = scheduleMaintenance(db, input);
    expect(task).toEqual({
      id: "MT-0001",
      equipmentId: "EQ-001",
      scheduledDate: "2026-12-01T10:00:00.000Z",
      task: "Calibrate microscope",
      technician: "test-tech",
      completed: false,
      completedAt: null,
    });
    expect(db.maintenance).toEqual([task]);
  });

  test("increments the ID of the existing task", () => {
    const db = database();
    db.maintenance.push({ id: "MT-0009" });
    expect(scheduleMaintenance(db, input).id).toBe("MT-0010");
  });

  test.each(["unknown-user", "test-admin"])("rejects assignment to %s", (technician) => {
    const db = database();
    const schedule = () => scheduleMaintenance(db, { ...input, technician });
    expect(schedule).toThrow(ValidationError);
    expect(schedule).toThrow("Assigned user must be an existing technician");
    expect(db.maintenance).toEqual([]);
  });

  test("rejects a task for unknown equipment", () => {
    const db = database();
    expect(() => scheduleMaintenance(db, { ...input, equipmentId: "EQ-999" })).toThrow(NotFoundError);
    expect(db.maintenance).toEqual([]);
  });

  test("rejects invalid task details", () => {
    const db = database();
    expect(() => scheduleMaintenance(db, { ...input, task: "x" })).toThrow(ValidationError);
    expect(db.maintenance).toEqual([]);
  });
});

describe("completeMaintenance", () => {
  function dbWithTask(status) {
    const db = database();
    db.equipment[0].status = status;
    db.maintenance.push({ id: "MT-0001", equipmentId: "EQ-001", completed: false, completedAt: null });
    return db;
  }

  test.each([
    ["under_maintenance", "available"],
    ["out_of_service", "out_of_service"],
    ["booked", "booked"],
  ])("completes a task and changes equipment from %s to %s", (before, after) => {
    const db = dbWithTask(before);
    const result = completeMaintenance(db, "MT-0001", now);
    expect(result).toBe(db.maintenance[0]);
    expect(result).toEqual({
      id: "MT-0001", equipmentId: "EQ-001", completed: true, completedAt: now.toISOString(),
    });
    expect(db.equipment[0].status).toBe(after);
  });

  test("reports a missing task", () => {
    expect(() => completeMaintenance(database(), "MT-9999", now)).toThrow(NotFoundError);
  });

  test("completes only the requested task and releases only its linked equipment", () => {
    const db = dbWithTask("under_maintenance");
    db.equipment.push({ id: "EQ-002", status: "under_maintenance" });
    const target = {
      id: "MT-0002", equipmentId: "EQ-002", completed: false, completedAt: null,
    };
    db.maintenance.push(target);

    expect(completeMaintenance(db, "MT-0002", now)).toBe(target);
    expect(db.maintenance).toEqual([
      { id: "MT-0001", equipmentId: "EQ-001", completed: false, completedAt: null },
      { id: "MT-0002", equipmentId: "EQ-002", completed: true, completedAt: now.toISOString() },
    ]);
    expect(db.equipment).toEqual([
      { id: "EQ-001", status: "under_maintenance" },
      { id: "EQ-002", status: "available" },
    ]);
  });

  test("rejects repeat completion and preserves the original timestamp", () => {
    const db = dbWithTask("under_maintenance");
    const task = db.maintenance[0];
    task.completed = true;
    task.completedAt = "2026-12-02T10:00:00.000Z";
    expect(() => completeMaintenance(db, task.id, now)).toThrow("already completed");
    expect(task.completedAt).toBe("2026-12-02T10:00:00.000Z");
    expect(db.equipment[0].status).toBe("under_maintenance");
  });
});
