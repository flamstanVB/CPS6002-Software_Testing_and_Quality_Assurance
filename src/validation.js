const { ValidationError } = require("./errors");

const LIMITS = {
  NAME_MIN: 3,
  NAME_MAX: 100,
  DESCRIPTION_MAX: 500,
  LOCATION_MIN: 2,
  LOCATION_MAX: 50,
  FAULT_DESCRIPTION_MIN: 10,
  FAULT_DESCRIPTION_MAX: 500,
  BOOKING_MIN_MINUTES: 30,
  BOOKING_MAX_HOURS: 8,
  BOOKING_MAX_DAYS_AHEAD: 90,
  PURPOSE_MAX: 200
};

const SEVERITIES = ["low", "medium", "high"];
const EQUIPMENT_ID_PATTERN = /^EQ-\d{3}$/;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function checkLength(value, field, min, max) {
  if (typeof value !== "string") {
    throw new ValidationError(`${field} must be text`);
  }
  const length = value.trim().length;
  if (length < min || length > max) {
    throw new ValidationError(`${field} must be between ${min} and ${max} characters`);
  }
  return value.trim();
}

function isValidEquipmentId(id) {
  return typeof id === "string" && EQUIPMENT_ID_PATTERN.test(id);
}

function parseDate(value, field) {
  if (value === undefined || value === null || value === "") {
    throw new ValidationError(`${field} is required`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`${field} is not a valid date`);
  }
  return date;
}

function validateEquipmentInput(input, { partial = false } = {}) {
  if (!input || typeof input !== "object") {
    throw new ValidationError("Equipment data is required");
  }
  const result = {};
  if (!partial || input.name !== undefined) {
    result.name = checkLength(input.name, "Name", LIMITS.NAME_MIN, LIMITS.NAME_MAX);
  }
  if (!partial || input.location !== undefined) {
    result.location = checkLength(input.location, "Location", LIMITS.LOCATION_MIN, LIMITS.LOCATION_MAX);
  }
  if (input.description !== undefined) {
    result.description = checkLength(input.description, "Description", 0, LIMITS.DESCRIPTION_MAX);
  } else if (!partial) {
    result.description = "";
  }
  return result;
}

function validateBookingInput(input, now = new Date()) {
  if (!input || typeof input !== "object") {
    throw new ValidationError("Booking data is required");
  }
  if (!isValidEquipmentId(input.equipmentId)) {
    throw new ValidationError("Equipment ID must look like EQ-001");
  }
  const start = parseDate(input.start, "Start time");
  const end = parseDate(input.end, "End time");

  if (start.getTime() < now.getTime()) {
    throw new ValidationError("Booking cannot start in the past");
  }
  if (end.getTime() <= start.getTime()) {
    throw new ValidationError("End time must be after start time");
  }
  const minutes = (end.getTime() - start.getTime()) / 60000;
  if (minutes < LIMITS.BOOKING_MIN_MINUTES) {
    throw new ValidationError(`Booking must be at least ${LIMITS.BOOKING_MIN_MINUTES} minutes`);
  }
  if (minutes > LIMITS.BOOKING_MAX_HOURS * 60) {
    throw new ValidationError(`Booking cannot be longer than ${LIMITS.BOOKING_MAX_HOURS} hours`);
  }
  const daysAhead = (start.getTime() - now.getTime()) / 86400000;
  if (daysAhead > LIMITS.BOOKING_MAX_DAYS_AHEAD) {
    throw new ValidationError(`Bookings can only be made up to ${LIMITS.BOOKING_MAX_DAYS_AHEAD} days ahead`);
  }
  let purpose = "";
  if (input.purpose !== undefined) {
    purpose = checkLength(input.purpose, "Purpose", 0, LIMITS.PURPOSE_MAX);
  }
  return { equipmentId: input.equipmentId, start: start.toISOString(), end: end.toISOString(), purpose };
}

function validateFaultInput(input) {
  if (!input || typeof input !== "object") {
    throw new ValidationError("Fault data is required");
  }
  if (!isValidEquipmentId(input.equipmentId)) {
    throw new ValidationError("Equipment ID must look like EQ-001");
  }
  const description = checkLength(
    input.description,
    "Description",
    LIMITS.FAULT_DESCRIPTION_MIN,
    LIMITS.FAULT_DESCRIPTION_MAX
  );
  const severity = typeof input.severity === "string" ? input.severity.toLowerCase() : input.severity;
  if (!SEVERITIES.includes(severity)) {
    throw new ValidationError("Severity must be low, medium or high");
  }
  return { equipmentId: input.equipmentId, description, severity };
}

function validateMaintenanceInput(input) {
  if (!input || typeof input !== "object") {
    throw new ValidationError("Maintenance data is required");
  }
  if (!isValidEquipmentId(input.equipmentId)) {
    throw new ValidationError("Equipment ID must look like EQ-001");
  }
  const scheduledDate = parseDate(input.scheduledDate, "Scheduled date");
  const task = checkLength(input.task, "Task", 3, 200);
  if (!isNonEmptyString(input.technician)) {
    throw new ValidationError("A technician must be assigned");
  }
  return {
    equipmentId: input.equipmentId,
    scheduledDate: scheduledDate.toISOString(),
    task,
    technician: input.technician.trim()
  };
}

module.exports = {
  LIMITS,
  SEVERITIES,
  isNonEmptyString,
  checkLength,
  isValidEquipmentId,
  parseDate,
  validateEquipmentInput,
  validateBookingInput,
  validateFaultInput,
  validateMaintenanceInput
};
