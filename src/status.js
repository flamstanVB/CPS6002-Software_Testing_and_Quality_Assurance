const { ValidationError } = require("./errors");

const STATUSES = ["available", "booked", "under_maintenance", "out_of_service"];

const TRANSITIONS = {
  available: ["booked", "under_maintenance", "out_of_service"],
  booked: ["available", "under_maintenance"],
  under_maintenance: ["available", "out_of_service"],
  out_of_service: ["under_maintenance"]
};

function isValidStatus(status) {
  return STATUSES.includes(status);
}

function canTransition(from, to) {
  if (!isValidStatus(from) || !isValidStatus(to)) {
    return false;
  }
  return TRANSITIONS[from].includes(to);
}

function assertTransition(from, to) {
  if (!isValidStatus(to)) {
    throw new ValidationError(`Unknown status: ${to}`);
  }
  if (from === to) {
    throw new ValidationError(`Equipment is already ${to}`);
  }
  if (!canTransition(from, to)) {
    throw new ValidationError(`Cannot change status from ${from} to ${to}`);
  }
  return true;
}

function isBookable(status) {
  return status === "available" || status === "booked";
}

module.exports = { STATUSES, TRANSITIONS, isValidStatus, canTransition, assertTransition, isBookable };
