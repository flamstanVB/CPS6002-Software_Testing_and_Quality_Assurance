const { STATUSES } = require("./status");
const { SEVERITIES } = require("./validation");
const { getOverdueMaintenance } = require("./maintenance");

function countByStatus(equipment) {
  const counts = {};
  STATUSES.forEach(s => {
    counts[s] = 0;
  });
  equipment.forEach(e => {
    if (counts[e.status] !== undefined) {
      counts[e.status] += 1;
    }
  });
  return counts;
}

function availabilityRate(equipment) {
  if (equipment.length === 0) {
    return 0;
  }
  const available = equipment.filter(e => e.status === "available").length;
  return Math.round((available / equipment.length) * 100);
}

function openFaultsBySeverity(faults) {
  const counts = {};
  SEVERITIES.forEach(s => {
    counts[s] = 0;
  });
  faults
    .filter(f => f.status !== "resolved")
    .forEach(f => {
      if (counts[f.severity] !== undefined) {
        counts[f.severity] += 1;
      }
    });
  return counts;
}

function buildSummary(db, now = new Date()) {
  const overdue = getOverdueMaintenance(db, now);
  return {
    totalEquipment: db.equipment.length,
    equipmentByStatus: countByStatus(db.equipment),
    availabilityRate: availabilityRate(db.equipment),
    openFaults: openFaultsBySeverity(db.faults),
    totalOpenFaults: db.faults.filter(f => f.status !== "resolved").length,
    activeBookings: db.bookings.filter(b => b.status === "active" && new Date(b.end) > now).length,
    overdueMaintenance: overdue.length,
    overdueTasks: overdue
  };
}

module.exports = { countByStatus, availabilityRate, openFaultsBySeverity, buildSummary };
