const {
  canChangeFaultStatus,
  listFaults,
  reportFault,
  updateFaultStatus,
} = require("../../src/faults");
const { NotFoundError, ValidationError } = require("../../src/errors");

const now = new Date("2026-12-01T10:00:00.000Z");
const user = { username: "test-academic" };
const input = {
  equipmentId: "EQ-001",
  description: "  Loose power cable  ",
  severity: "HIGH",
};

function database(status = "available", faults = []) {
  return { equipment: [{ id: "EQ-001", status }], faults };
}

describe("canChangeFaultStatus", () => {
  const statuses = ["open", "in_progress", "resolved"];

  test.each([
    ["open", [false, true, true]],
    ["in_progress", [false, false, true]],
    ["resolved", [false, false, false]],
    ["unknown", [false, false, false]],
  ])("applies the fault transition rules from %s", (from, expected) => {
    expect(statuses.map((to) => canChangeFaultStatus(from, to))).toEqual(expected);
  });

  test("rejects an unknown target status", () => {
    expect(canChangeFaultStatus("open", "unknown")).toBe(false);
  });
});

describe("reportFault", () => {
  test("adds an open fault and takes affected available equipment out of service", () => {
    const db = database();
    const fault = reportFault(db, input, user, now);

    expect(fault).toEqual({
      id: "FT-0001",
      equipmentId: "EQ-001",
      description: "Loose power cable",
      severity: "high",
      status: "open",
      reportedBy: user.username,
      reportedAt: now.toISOString(),
    });
    expect(db.faults).toEqual([fault]);
    expect(db.equipment[0].status).toBe("out_of_service");
  });

  test.each([
    ["low", "available"],
    ["medium", "available"],
    ["high", "booked"],
  ])("records a %s fault and preserves the %s equipment status", (severity, status) => {
    const db = database(status, [{ id: "FT-0005" }]);
    const fault = reportFault(db, { ...input, severity }, user, now);

    expect(fault.id).toBe("FT-0006");
    expect(db.faults[1]).toBe(fault);
    expect(db.equipment[0].status).toBe(status);
  });

  test("rejects unknown equipment and leaves the database unchanged", () => {
    const db = database();

    expect(() => reportFault(db, { ...input, equipmentId: "EQ-999" }, user, now))
      .toThrow(NotFoundError);
    expect(db).toEqual(database());
  });

  test("rejects invalid fault data before changing equipment or adding a fault", () => {
    const db = database();

    expect(() => reportFault(db, { ...input, description: "Short" }, user, now))
      .toThrow(ValidationError);
    expect(db).toEqual(database());
  });
});

describe("updateFaultStatus", () => {
  test("moves an open fault to in progress", () => {
    const fault = { id: "FT-0001", status: "open" };
    const db = database("available", [fault]);

    expect(updateFaultStatus(db, fault.id, "in_progress", now)).toBe(fault);
    expect(db.faults).toEqual([{ id: fault.id, status: "in_progress" }]);
  });

  test("resolves only the fault with the requested ID", () => {
    const other = { id: "FT-0001", status: "open" };
    const target = { id: "FT-0002", status: "in_progress" };
    const db = database("out_of_service", [other, target]);

    expect(updateFaultStatus(db, "FT-0002", "resolved", now)).toBe(target);
    expect(db.faults).toEqual([
      { id: "FT-0001", status: "open" },
      { id: "FT-0002", status: "resolved", resolvedAt: now.toISOString() },
    ]);
  });

  test.each(["open", "in_progress"])("timestamps resolution from %s", (status) => {
    const fault = { id: "FT-0001", status };
    const db = database("out_of_service", [fault]);

    expect(updateFaultStatus(db, fault.id, "resolved", now)).toEqual({
      id: fault.id,
      status: "resolved",
      resolvedAt: now.toISOString(),
    });
    expect(db.faults[0]).toBe(fault);
    expect(db.equipment[0].status).toBe("out_of_service");
  });

  test.each([
    ["open", "unknown", "Unknown fault status"],
    ["resolved", "open", "Cannot change fault from resolved to open"],
  ])("rejects a change from %s to %s without updating the fault", (from, to, message) => {
    const fault = { id: "FT-0001", status: from };
    const db = database("available", [fault]);

    expect(() => updateFaultStatus(db, fault.id, to, now)).toThrow(message);
    expect(fault).toEqual({ id: fault.id, status: from });
  });

  test("reports an unknown fault", () => {
    expect(() => updateFaultStatus(database(), "FT-9999", "resolved", now))
      .toThrow(NotFoundError);
  });
});

describe("listFaults", () => {
  const openFault = { id: "FT-0001", status: "open" };
  const resolvedFault = { id: "FT-0002", status: "resolved" };

  test("returns all faults when no status filter is supplied", () => {
    const db = database("available", [openFault, resolvedFault]);

    expect(listFaults(db)).toEqual([openFault, resolvedFault]);
  });

  test("returns only faults with the requested status", () => {
    const db = database("available", [openFault, resolvedFault]);

    expect(listFaults(db, { status: "open" })).toEqual([openFault]);
  });
});