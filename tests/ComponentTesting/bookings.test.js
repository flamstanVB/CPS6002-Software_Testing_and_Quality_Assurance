const { overlaps, findConflicts, nextBookingId, createBooking, listBookings, cancelBooking } = require("../../src/bookings");
const { buildSeed } = require("../../src/seed");

const now = new Date("2026-12-01T09:00:00.000Z");

const admin = { id: 1, username: "admin", role: "admin" };
const technician = { id: 2, username: "tech", role: "technician" };
const academic = { id: 4, username: "academic", role: "academic" };
const otherAcademic = { id: 5, username: "academic2", role: "academic" };

const newBooking = {
  equipmentId: "EQ-003",
  start: "2026-12-06T10:00:00.000Z",
  end: "2026-12-06T12:00:00.000Z"
};

let db;

beforeEach(() => {
  db = buildSeed(now);
});

describe("overlaps - equivalence classes (existing booking 10:00 to 12:00)", () => {
  const a = "2026-12-06T10:00:00.000Z";
  const b = "2026-12-06T12:00:00.000Z";

  test("new booking entirely before does not overlap", () => {
    expect(overlaps("2026-12-06T07:00:00.000Z", "2026-12-06T09:00:00.000Z", a, b)).toBe(false);
  });

  test("new booking entirely after does not overlap", () => {
    expect(overlaps("2026-12-06T13:00:00.000Z", "2026-12-06T14:00:00.000Z", a, b)).toBe(false);
  });

  test("new booking ending exactly at start does not overlap (back to back)", () => {
    expect(overlaps("2026-12-06T09:00:00.000Z", a, a, b)).toBe(false);
  });

  test("new booking starting exactly at end does not overlap (back to back)", () => {
    expect(overlaps(b, "2026-12-06T13:00:00.000Z", a, b)).toBe(false);
  });

  test("new booking overlapping the start overlaps", () => {
    expect(overlaps("2026-12-06T09:00:00.000Z", "2026-12-06T11:00:00.000Z", a, b)).toBe(true);
  });

  test("new booking overlapping the end overlaps", () => {
    expect(overlaps("2026-12-06T11:00:00.000Z", "2026-12-06T13:00:00.000Z", a, b)).toBe(true);
  });

  test("new booking inside the existing one overlaps", () => {
    expect(overlaps("2026-12-06T10:30:00.000Z", "2026-12-06T11:30:00.000Z", a, b)).toBe(true);
  });

  test("new booking containing the existing one overlaps", () => {
    expect(overlaps("2026-12-06T09:00:00.000Z", "2026-12-06T13:00:00.000Z", a, b)).toBe(true);
  });

  test("identical times overlap", () => {
    expect(overlaps(a, b, a, b)).toBe(true);
  });
});

describe("findConflicts", () => {
  test("returns an active overlapping booking", () => {
    createBooking(db, newBooking, academic, now);
    expect(findConflicts(db.bookings, "EQ-003", newBooking.start, newBooking.end).length).toBe(1);
  });

  test("ignores cancelled bookings", () => {
    const booking = createBooking(db, newBooking, academic, now);
    booking.status = "cancelled";
    expect(findConflicts(db.bookings, "EQ-003", newBooking.start, newBooking.end).length).toBe(0);
  });

  test("ignores bookings for other equipment", () => {
    createBooking(db, newBooking, academic, now);
    expect(findConflicts(db.bookings, "EQ-005", newBooking.start, newBooking.end).length).toBe(0);
  });
});

describe("nextBookingId - BVA", () => {
  test("empty list gives BK-0001", () => {
    expect(nextBookingId([])).toBe("BK-0001");
  });

  test("follows the highest existing ID", () => {
    expect(nextBookingId([{ id: "BK-0001" }, { id: "BK-0009" }])).toBe("BK-0010");
  });
});

describe("createBooking - decision table (equipment status x conflict)", () => {
  test("R1: available, no conflict - booking created", () => {
    const booking = createBooking(db, newBooking, academic, now);
    expect(booking.status).toBe("active");
    expect(booking.userId).toBe(4);
    expect(db.bookings.length).toBe(4);
  });

  test("R2: booked, no conflict - booking created", () => {
    db.equipment.find(e => e.id === "EQ-003").status = "booked";
    expect(createBooking(db, newBooking, academic, now).status).toBe("active");
  });

  test("R3: under_maintenance - rejected", () => {
    db.equipment.find(e => e.id === "EQ-003").status = "under_maintenance";
    expect(() => createBooking(db, newBooking, academic, now)).toThrow("cannot be booked");
  });

  test("R4: out_of_service - rejected", () => {
    db.equipment.find(e => e.id === "EQ-003").status = "out_of_service";
    expect(() => createBooking(db, newBooking, academic, now)).toThrow("cannot be booked");
  });

  test("R5: available, conflict with active booking - rejected", () => {
    createBooking(db, newBooking, academic, now);
    expect(() => createBooking(db, newBooking, otherAcademic, now)).toThrow("already booked");
  });

  test("R6: available, only a cancelled booking at that time - booking created", () => {
    const first = createBooking(db, newBooking, academic, now);
    first.status = "cancelled";
    expect(createBooking(db, newBooking, otherAcademic, now).status).toBe("active");
  });

  test("equipment that does not exist - rejected", () => {
    expect(() => createBooking(db, { ...newBooking, equipmentId: "EQ-999" }, academic, now)).toThrow("not found");
  });

  test("rejected booking is not saved", () => {
    db.equipment.find(e => e.id === "EQ-003").status = "out_of_service";
    expect(() => createBooking(db, newBooking, academic, now)).toThrow();
    expect(db.bookings.length).toBe(3);
  });
});

describe("listBookings", () => {
  test("academic only sees their own bookings", () => {
    const result = listBookings(db, academic);
    expect(result.length).toBe(2);
    expect(result.every(b => b.userId === 4)).toBe(true);
  });

  test("admin sees all bookings", () => {
    expect(listBookings(db, admin).length).toBe(3);
  });

  test("technician sees all bookings", () => {
    expect(listBookings(db, technician).length).toBe(3);
  });
});

describe("cancelBooking - decision table (role x owner x booking state)", () => {
  test("R1: academic cancels own active future booking - cancelled", () => {
    const booking = createBooking(db, newBooking, academic, now);
    expect(cancelBooking(db, booking.id, academic, now).status).toBe("cancelled");
  });

  test("R2: academic cancels someone else's booking - forbidden", () => {
    const booking = createBooking(db, newBooking, academic, now);
    expect(() => cancelBooking(db, booking.id, otherAcademic, now)).toThrow("only cancel your own");
  });

  test("R3: admin cancels someone else's booking - cancelled", () => {
    const booking = createBooking(db, newBooking, academic, now);
    expect(cancelBooking(db, booking.id, admin, now).status).toBe("cancelled");
  });

  test("R4: technician cancels a booking - forbidden", () => {
    const booking = createBooking(db, newBooking, academic, now);
    expect(() => cancelBooking(db, booking.id, technician, now)).toThrow("only cancel your own");
  });

  test("R5: booking already cancelled - rejected", () => {
    const booking = createBooking(db, newBooking, academic, now);
    cancelBooking(db, booking.id, academic, now);
    expect(() => cancelBooking(db, booking.id, academic, now)).toThrow("already cancelled");
  });

  test("R6: booking already finished - rejected", () => {
    const booking = createBooking(db, newBooking, academic, now);
    const later = new Date("2026-12-07T09:00:00.000Z");
    expect(() => cancelBooking(db, booking.id, academic, later)).toThrow("already finished");
  });

  test("booking that does not exist - not found", () => {
    expect(() => cancelBooking(db, "BK-9999", admin, now)).toThrow("not found");
  });
});