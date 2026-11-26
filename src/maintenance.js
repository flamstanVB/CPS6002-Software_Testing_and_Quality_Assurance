const { NotFoundError, ValidationError } = require("./errors");
const { validateMaintenanceInput } = require("./validation");
const { getEquipment } = require("./equipment");

function nextMaintenanceId(tasks) {
  const numbers = tasks.map(t => parseInt(String(t.id).replace("MT-", ""), 10)).filter(n => !Number.isNaN(n));
  const next = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
  return `MT-${String(next).padStart(4, "0")}`;
}

function isOverdue(task, now = new Date()) {
  if (!task || task.completed) {
    return false;
  }
  return new Date(task.scheduledDate).getTime() < now.getTime();
}

function daysOverdue(task, now = new Date()) {
  if (!isOverdue(task, now)) {
    return 0;
  }
  return Math.floor((now.getTime() - new Date(task.scheduledDate).getTime()) / 86400000);
}

function scheduleMaintenance(db, input) {
  const data = validateMaintenanceInput(input);
  getEquipment(db, data.equipmentId);
  const technician = db.users.find(u => u.username === data.technician && u.role === "technician");
  if (!technician) {
    throw new ValidationError("Assigned user must be an existing technician");
  }
  const task = { id: nextMaintenanceId(db.maintenance), ...data, completed: false, completedAt: null };
  db.maintenance.push(task);
  return task;
}

function completeMaintenance(db, taskId, now = new Date()) {
  const task = db.maintenance.find(t => t.id === taskId);
  if (!task) {
    throw new NotFoundError(`Maintenance task ${taskId} not found`);
  }
  if (task.completed) {
    throw new ValidationError("Maintenance task is already completed");
  }
  task.completed = true;
  task.completedAt = now.toISOString();
  const equipment = db.equipment.find(e => e.id === task.equipmentId);
  if (equipment && equipment.status === "under_maintenance") {
    equipment.status = "available";
  }
  return task;
}

function listMaintenance(db, now = new Date()) {
  return db.maintenance.map(t => ({ ...t, overdue: isOverdue(t, now), daysOverdue: daysOverdue(t, now) }));
}

function getOverdueMaintenance(db, now = new Date()) {
  return listMaintenance(db, now).filter(t => t.overdue);
}

module.exports = {
  nextMaintenanceId,
  isOverdue,
  daysOverdue,
  scheduleMaintenance,
  completeMaintenance,
  listMaintenance,
  getOverdueMaintenance
};
