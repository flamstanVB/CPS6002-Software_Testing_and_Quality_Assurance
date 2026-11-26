const { NotFoundError, ValidationError } = require("./errors");
const { validateFaultInput } = require("./validation");
const { getEquipment } = require("./equipment");
const { canTransition } = require("./status");

const FAULT_STATUSES = ["open", "in_progress", "resolved"];

const FAULT_TRANSITIONS = {
  open: ["in_progress", "resolved"],
  in_progress: ["resolved"],
  resolved: []
};

function canChangeFaultStatus(from, to) {
  return Boolean(FAULT_TRANSITIONS[from]) && FAULT_TRANSITIONS[from].includes(to);
}

function nextFaultId(faults) {
  const numbers = faults.map(f => parseInt(String(f.id).replace("FT-", ""), 10)).filter(n => !Number.isNaN(n));
  const next = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
  return `FT-${String(next).padStart(4, "0")}`;
}

function reportFault(db, input, user, now = new Date()) {
  const data = validateFaultInput(input);
  const equipment = getEquipment(db, data.equipmentId);
  const fault = {
    id: nextFaultId(db.faults),
    ...data,
    status: "open",
    reportedBy: user.username,
    reportedAt: now.toISOString()
  };
  db.faults.push(fault);
  if (data.severity === "high" && canTransition(equipment.status, "out_of_service")) {
    equipment.status = "out_of_service";
  }
  return fault;
}

function updateFaultStatus(db, faultId, newStatus, now = new Date()) {
  const fault = db.faults.find(f => f.id === faultId);
  if (!fault) {
    throw new NotFoundError(`Fault ${faultId} not found`);
  }
  if (!FAULT_STATUSES.includes(newStatus)) {
    throw new ValidationError(`Unknown fault status: ${newStatus}`);
  }
  if (!canChangeFaultStatus(fault.status, newStatus)) {
    throw new ValidationError(`Cannot change fault from ${fault.status} to ${newStatus}`);
  }
  fault.status = newStatus;
  if (newStatus === "resolved") {
    fault.resolvedAt = now.toISOString();
  }
  return fault;
}

function listFaults(db, { status = "" } = {}) {
  return db.faults.filter(f => !status || f.status === status);
}

module.exports = {
  FAULT_STATUSES,
  FAULT_TRANSITIONS,
  canChangeFaultStatus,
  nextFaultId,
  reportFault,
  updateFaultStatus,
  listFaults
};
