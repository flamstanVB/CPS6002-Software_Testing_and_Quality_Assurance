const { validateBookingInput, isValidEquipmentId, parseDate } = require("../../src/validation");

const now = new Date("2026-12-01T09:00:00.000Z");
const start = "2026-12-02T09:00:00.000Z";

const addMinutes = (iso, mins) => new Date(new Date(iso).getTime() + mins * 60000).toISOString();
const addDays = days => new Date(now.getTime() + days * 86400000).toISOString();

const booking = (overrides = {}) => ({
  equipmentId: "EQ-001",
  start,
  end: addMinutes(start, 60),
  ...overrides
});

describe("validateBookingInput - duration BVA (30 min to 8 hours)", () => {
  test("29 minutes is rejected (min - 1)", () => {
    expect(() => validateBookingInput(booking({ end: addMinutes(start, 29) }), now)).toThrow("at least 30 minutes");
  });

  test("30 minutes is accepted (min)", () => {
    expect(validateBookingInput(booking({ end: addMinutes(start, 30) }), now).end).toBe(addMinutes(start, 30));
  });

  test("31 minutes is accepted (min + 1)", () => {
    expect(validateBookingInput(booking({ end: addMinutes(start, 31) }), now).end).toBe(addMinutes(start, 31));
  });

  test("4 hours is accepted (nominal)", () => {
    expect(validateBookingInput(booking({ end: addMinutes(start, 240) }), now).end).toBe(addMinutes(start, 240));
  });

  test("479 minutes is accepted (max - 1)", () => {
    expect(validateBookingInput(booking({ end: addMinutes(start, 479) }), now).end).toBe(addMinutes(start, 479));
  });

  test("480 minutes is accepted (max)", () => {
    expect(validateBookingInput(booking({ end: addMinutes(start, 480) }), now).end).toBe(addMinutes(start, 480));
  });

  test("481 minutes is rejected (max + 1)", () => {
    expect(() => validateBookingInput(booking({ end: addMinutes(start, 481) }), now)).toThrow("longer than 8 hours");
  });
});

describe("validateBookingInput - days ahead BVA (max 90 days)", () => {
  test("89 days ahead is accepted", () => {
    const s = addDays(89);
    expect(validateBookingInput(booking({ start: s, end: addMinutes(s, 60) }), now).start).toBe(s);
  });

  test("90 days ahead is accepted", () => {
    const s = addDays(90);
    expect(validateBookingInput(booking({ start: s, end: addMinutes(s, 60) }), now).start).toBe(s);
  });

  test("91 days ahead is rejected", () => {
    const s = addDays(91);
    expect(() => validateBookingInput(booking({ start: s, end: addMinutes(s, 60) }), now)).toThrow("90 days ahead");
  });
});

describe("validateBookingInput - start and end time BVA", () => {
  test("start 1 ms before now is rejected", () => {
    const s = new Date(now.getTime() - 1).toISOString();
    expect(() => validateBookingInput(booking({ start: s, end: addMinutes(s, 60) }), now)).toThrow("in the past");
  });

  test("start exactly now is accepted", () => {
    const s = now.toISOString();
    expect(validateBookingInput(booking({ start: s, end: addMinutes(s, 60) }), now).start).toBe(s);
  });

  test("end equal to start is rejected", () => {
    expect(() => validateBookingInput(booking({ end: start }), now)).toThrow("End time must be after start time");
  });

  test("end before start is rejected", () => {
    expect(() => validateBookingInput(booking({ end: addMinutes(start, -60) }), now)).toThrow("End time must be after start time");
  });
});

describe("validateBookingInput - invalid inputs (ECP)", () => {
  test("missing booking data is rejected", () => {
    expect(() => validateBookingInput(null, now)).toThrow("Booking data is required");
  });

  test("invalid equipment ID is rejected", () => {
    expect(() => validateBookingInput(booking({ equipmentId: "EQ-1" }), now)).toThrow("EQ-001");
  });

  test("missing start time is rejected", () => {
    expect(() => validateBookingInput(booking({ start: "" }), now)).toThrow("Start time is required");
  });

  test("invalid end date is rejected", () => {
    expect(() => validateBookingInput(booking({ end: "not-a-date" }), now)).toThrow("End time is not a valid date");
  });

  test("purpose of 200 characters is accepted", () => {
    expect(validateBookingInput(booking({ purpose: "a".repeat(200) }), now).purpose.length).toBe(200);
  });

  test("purpose of 201 characters is rejected", () => {
    expect(() => validateBookingInput(booking({ purpose: "a".repeat(201) }), now)).toThrow("Purpose must be between 0 and 200");
  });
    
  test("purpose that is not text is rejected", () => {
    expect(() => validateBookingInput(booking({ purpose: 123 }), now)).toThrow("Purpose must be text");
  });

  test("no purpose defaults to empty text", () => {
    expect(validateBookingInput(booking(), now).purpose).toBe("");
  });
});

describe("isValidEquipmentId - equivalence classes", () => {
  test("EQ-001 is valid", () => {
    expect(isValidEquipmentId("EQ-001")).toBe(true);
  });

  test("lowercase eq-001 is invalid", () => {
    expect(isValidEquipmentId("eq-001")).toBe(false);
  });

  test("too few digits EQ-01 is invalid", () => {
    expect(isValidEquipmentId("EQ-01")).toBe(false);
  });

  test("too many digits EQ-0001 is invalid", () => {
    expect(isValidEquipmentId("EQ-0001")).toBe(false);
  });

  test("wrong prefix XX-001 is invalid", () => {
    expect(isValidEquipmentId("XX-001")).toBe(false);
  });

  test("a number is invalid", () => {
    expect(isValidEquipmentId(1)).toBe(false);
  });

  test("null is invalid", () => {
    expect(isValidEquipmentId(null)).toBe(false);
  });
});

describe("parseDate", () => {
  test("valid ISO date returns a Date", () => {
    expect(parseDate(start, "Start").toISOString()).toBe(start);
  });

  test("undefined throws required", () => {
    expect(() => parseDate(undefined, "Start")).toThrow("Start is required");
  });

  test("null throws required", () => {
    expect(() => parseDate(null, "Start")).toThrow("Start is required");
  });

  test("garbage text throws not valid", () => {
    expect(() => parseDate("hello", "Start")).toThrow("Start is not a valid date");
  });
});