const {
  checkLength,
  validateEquipmentInput,
  validateFaultInput,
  validateMaintenanceInput,
} = require("../../src/validation");
const { ValidationError } = require("../../src/errors");

describe("checkLength", () => {
  test.each([["  abc  ", "abc"], ["abcde", "abcde"]])(
    "trims %p and accepts the inclusive boundaries",
    (value, expected) => expect(checkLength(value, "Field", 3, 5)).toBe(expected)
  );

  test.each([" ab ", "abcdef"])("rejects %p outside the length range", (value) => {
    expect(() => checkLength(value, "Field", 3, 5))
      .toThrow("Field must be between 3 and 5 characters");
  });

  test("rejects non-text inputs with a validation error", () => {
    expect(() => checkLength(123, "Field", 3, 5)).toThrow(ValidationError);
    expect(() => checkLength(123, "Field", 3, 5)).toThrow("Field must be text");
  });
});

describe("validateEquipmentInput", () => {
  const valid = { name: "Microscope", location: "Lab A" };

  test("trims required fields and defaults the description to an empty string", () => {
    expect(validateEquipmentInput({ name: "  Scope ", location: " A1 " }))
      .toEqual({ name: "Scope", location: "A1", description: "" });
  });

  test.each([[3, 2], [100, 50]])("accepts name and location lengths %i and %i", (name, location) => {
    const input = { name: "n".repeat(name), location: "l".repeat(location), description: "d".repeat(500) };
    expect(validateEquipmentInput(input)).toEqual(input);
  });

  test.each([
    [{ name: "ab" }, "Name must be between 3 and 100 characters"],
    [{ name: "x".repeat(101) }, "Name must be between 3 and 100 characters"],
    [{ location: "a" }, "Location must be between 2 and 50 characters"],
    [{ location: "x".repeat(51) }, "Location must be between 2 and 50 characters"],
    [{ description: "x".repeat(501) }, "Description must be between 0 and 500 characters"],
    [{ name: undefined }, "Name must be text"],
    [{ location: undefined }, "Location must be text"],
  ])("rejects invalid fields in %p", (changes, message) => {
    expect(() => validateEquipmentInput({ ...valid, ...changes })).toThrow(message);
  });

  test("validates only supplied fields when editing part of a record", () => {
    expect(validateEquipmentInput({ description: "  Updated  " }, { partial: true }))
      .toEqual({ description: "Updated" });
    expect(() => validateEquipmentInput({ name: "ab" }, { partial: true }))
      .toThrow("Name must be between 3 and 100 characters");
  });

  test("requires equipment data", () => {
    expect(() => validateEquipmentInput(null)).toThrow("Equipment data is required");
  });
});

describe("validateFaultInput", () => {
  const valid = { equipmentId: "EQ-001", description: "Loose power cable", severity: "medium" };

  test.each([["LOW", "low", 10], ["Medium", "medium", 20], ["HIGH", "high", 500]])(
    "normalises %s and accepts a description of %s severity with length %i",
    (severity, expected, length) => {
      const description = "d".repeat(length);
      expect(validateFaultInput({ ...valid, description: ` ${description} `, severity }))
        .toEqual({ equipmentId: "EQ-001", description, severity: expected });
    }
  );

  test.each([
    [{ equipmentId: "EQ-1" }, "Equipment ID must look like EQ-001"],
    [{ description: "d".repeat(9) }, "Description must be between 10 and 500 characters"],
    [{ description: "d".repeat(501) }, "Description must be between 10 and 500 characters"],
    [{ severity: "critical" }, "Severity must be low, medium or high"],
    [{ severity: null }, "Severity must be low, medium or high"],
  ])("rejects invalid fields in %p", (changes, message) => {
    expect(() => validateFaultInput({ ...valid, ...changes })).toThrow(message);
  });

  test("requires fault data", () => {
    expect(() => validateFaultInput(null)).toThrow("Fault data is required");
  });
});

describe("validateMaintenanceInput", () => {
  const valid = {
    equipmentId: "EQ-001",
    scheduledDate: "2026-12-01T11:00:00+01:00",
    task: "Calibrate microscope",
    technician: "test-tech",
  };

  test.each([3, 200])("normalises a maintenance input with a task of length %i", (length) => {
    const task = "t".repeat(length);
    expect(validateMaintenanceInput({ ...valid, task: ` ${task} `, technician: " test-tech " }))
      .toEqual({ ...valid, task, scheduledDate: "2026-12-01T10:00:00.000Z" });
  });

  test.each([
    [{ equipmentId: "EQ-1" }, "Equipment ID must look like EQ-001"],
    [{ scheduledDate: undefined }, "Scheduled date is required"],
    [{ scheduledDate: "invalid" }, "Scheduled date is not a valid date"],
    [{ task: "ab" }, "Task must be between 3 and 200 characters"],
    [{ task: "t".repeat(201) }, "Task must be between 3 and 200 characters"],
    [{ technician: "   " }, "A technician must be assigned"],
    [{ technician: 42 }, "A technician must be assigned"],
  ])("rejects invalid fields in %p", (changes, message) => {
    expect(() => validateMaintenanceInput({ ...valid, ...changes })).toThrow(message);
  });

  test("requires maintenance data", () => {
    expect(() => validateMaintenanceInput(null)).toThrow("Maintenance data is required");
  });
});
