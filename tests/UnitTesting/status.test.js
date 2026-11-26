const { canTransition, assertTransition, isBookable } = require("../../src/status");

describe("canTransition - allowed transitions", () => {
  test("available to booked is allowed", () => {
    expect(canTransition("available", "booked")).toBe(true);
  });

  test("available to under_maintenance is allowed", () => {
    expect(canTransition("available", "under_maintenance")).toBe(true);
  });

  test("available to out_of_service is allowed", () => {
    expect(canTransition("available", "out_of_service")).toBe(true);
  });

  test("booked to available is allowed", () => {
    expect(canTransition("booked", "available")).toBe(true);
  });

  test("booked to under_maintenance is allowed", () => {
    expect(canTransition("booked", "under_maintenance")).toBe(true);
  });

  test("under_maintenance to available is allowed", () => {
    expect(canTransition("under_maintenance", "available")).toBe(true);
  });

  test("under_maintenance to out_of_service is allowed", () => {
    expect(canTransition("under_maintenance", "out_of_service")).toBe(true);
  });

  test("out_of_service to under_maintenance is allowed", () => {
    expect(canTransition("out_of_service", "under_maintenance")).toBe(true);
  });
});

describe("canTransition - blocked transitions", () => {
  test("booked to out_of_service is blocked", () => {
    expect(canTransition("booked", "out_of_service")).toBe(false);
  });

  test("under_maintenance to booked is blocked", () => {
    expect(canTransition("under_maintenance", "booked")).toBe(false);
  });

  test("out_of_service to available is blocked", () => {
    expect(canTransition("out_of_service", "available")).toBe(false);
  });

  test("out_of_service to booked is blocked", () => {
    expect(canTransition("out_of_service", "booked")).toBe(false);
  });

  test("unknown from status is blocked", () => {
    expect(canTransition("broken", "available")).toBe(false);
  });

  test("unknown to status is blocked", () => {
    expect(canTransition("available", "broken")).toBe(false);
  });
});

describe("assertTransition - exceptions", () => {
  test("valid transition returns true", () => {
    expect(assertTransition("available", "booked")).toBe(true);
  });

  test("same status throws", () => {
    expect(() => assertTransition("available", "available")).toThrow("already available");
  });

  test("blocked transition throws", () => {
    expect(() => assertTransition("out_of_service", "available")).toThrow("Cannot change status");
  });

  test("unknown status throws", () => {
    expect(() => assertTransition("available", "broken")).toThrow("Unknown status");
  });
});

describe("isBookable - equivalence classes", () => {
  test("available is bookable", () => {
    expect(isBookable("available")).toBe(true);
  });

  test("booked is bookable", () => {
    expect(isBookable("booked")).toBe(true);
  });

  test("under_maintenance is not bookable", () => {
    expect(isBookable("under_maintenance")).toBe(false);
  });

  test("out_of_service is not bookable", () => {
    expect(isBookable("out_of_service")).toBe(false);
  });
});