const {
  countByStatus,
  availabilityRate,
  openFaultsBySeverity,
  buildSummary,
} = require("../../src/reports");

const emptyStatuses = { available: 0, booked: 0, under_maintenance: 0, out_of_service: 0 };
const emptySeverities = { low: 0, medium: 0, high: 0 };

describe("countByStatus", () => {
  test("returns zero for every known status on an empty inventory", () => {
    expect(countByStatus([])).toEqual(emptyStatuses);
  });

  test("counts known statuses and ignores an unrecognised status", () => {
    const equipment = ["available", "available", "booked", "under_maintenance", "unknown"]
      .map((status) => ({ status }));
    expect(countByStatus(equipment)).toEqual({
      available: 2, booked: 1, under_maintenance: 1, out_of_service: 0,
    });
  });
});

describe("availabilityRate", () => {
  test.each([
    [[], 0],
    [["available"], 100],
    [["booked", "under_maintenance", "out_of_service"], 0],
    [["available", "booked", "under_maintenance"], 33],
    [["available", "available", "booked"], 67],
  ])("calculates the rounded percentage for %p", (statuses, percentage) => {
    expect(availabilityRate(statuses.map((status) => ({ status })))).toBe(percentage);
  });
});

describe("openFaultsBySeverity", () => {
  test("returns zero for every severity when there are no faults", () => {
    expect(openFaultsBySeverity([])).toEqual(emptySeverities);
  });

  test("counts open and in-progress faults by known severity", () => {
    const faults = [
      { status: "open", severity: "high" },
      { status: "in_progress", severity: "medium" },
      { status: "open", severity: "medium" },
      { status: "resolved", severity: "low" },
      { status: "open", severity: "unknown" },
    ];
    expect(openFaultsBySeverity(faults)).toEqual({ low: 0, medium: 2, high: 1 });
  });
});

describe("buildSummary", () => {
  const now = new Date("2026-12-03T10:00:00.000Z");

  test("returns a summary with zero counts for an empty database", () => {
    expect(buildSummary({ equipment: [], bookings: [], faults: [], maintenance: [] }, now))
      .toEqual({
        totalEquipment: 0,
        equipmentByStatus: emptyStatuses,
        availabilityRate: 0,
        openFaults: emptySeverities,
        totalOpenFaults: 0,
        activeBookings: 0,
        overdueMaintenance: 0,
        overdueTasks: [],
      });
  });

  test("summarises the inventory, open faults, live bookings and overdue work as of now", () => {
    const overdue = { id: "MT-0001", scheduledDate: "2026-12-01T09:00:00.000Z", completed: false };
    const later = "2026-12-03T10:00:00.001Z";
    const db = {
      equipment: [{ status: "available" }, { status: "booked" }, { status: "under_maintenance" }],
      faults: [
        { status: "in_progress", severity: "low" },
        { status: "open", severity: "high" },
        { status: "resolved", severity: "medium" },
      ],
      bookings: [
        { status: "active", end: later },
        { status: "active", end: now.toISOString() },
        { status: "cancelled", end: later },
      ],
      maintenance: [
        overdue,
        { id: "MT-0002", scheduledDate: now.toISOString(), completed: false },
        { id: "MT-0003", scheduledDate: overdue.scheduledDate, completed: true },
      ],
    };

    expect(buildSummary(db, now)).toEqual({
      totalEquipment: 3,
      equipmentByStatus: { available: 1, booked: 1, under_maintenance: 1, out_of_service: 0 },
      availabilityRate: 33,
      openFaults: { low: 1, medium: 0, high: 1 },
      totalOpenFaults: 2,
      activeBookings: 1,
      overdueMaintenance: 1,
      overdueTasks: [{ ...overdue, overdue: true, daysOverdue: 2 }],
    });
  });
});
