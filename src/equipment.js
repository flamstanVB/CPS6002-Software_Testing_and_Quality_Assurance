const { NotFoundError, ConflictError } = require("./errors");
const { validateEquipmentInput } = require("./validation");
const { assertTransition } = require("./status");

function generateEquipmentId(equipment) {
  const numbers = equipment
    .map(e => parseInt(String(e.id).replace("EQ-", ""), 10))
    .filter(n => !Number.isNaN(n));
  const next = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
  if (next > 999) {
    throw new ConflictError("Equipment ID limit reached");
  }
  return `EQ-${String(next).padStart(3, "0")}`;
}

function listEquipment(db) {
  return [...db.equipment];
}

function getEquipment(db, id) {
  const item = db.equipment.find(e => e.id === id);
  if (!item) {
    throw new NotFoundError(`Equipment ${id} not found`);
  }
  return item;
}

function searchEquipment(db, { query = "", status = "", location = "" } = {}) {
  const q = String(query).trim().toLowerCase();
  const loc = String(location).trim().toLowerCase();
  return db.equipment.filter(e => {
    const matchesQuery =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      (e.description || "").toLowerCase().includes(q);
    const matchesStatus = !status || e.status === status;
    const matchesLocation = !loc || e.location.toLowerCase().includes(loc);
    return matchesQuery && matchesStatus && matchesLocation;
  });
}

function createEquipment(db, input) {
  const data = validateEquipmentInput(input);
  const duplicate = db.equipment.find(
    e => e.name.toLowerCase() === data.name.toLowerCase() && e.location.toLowerCase() === data.location.toLowerCase()
  );
  if (duplicate) {
    throw new ConflictError("Equipment with this name already exists in this location");
  }
  const item = { id: generateEquipmentId(db.equipment), ...data, status: "available" };
  db.equipment.push(item);
  return item;
}

function updateEquipment(db, id, input) {
  const item = getEquipment(db, id);
  const data = validateEquipmentInput(input, { partial: true });
  Object.assign(item, data);
  return item;
}

function deleteEquipment(db, id, now = new Date()) {
  const item = getEquipment(db, id);
  const hasFutureBooking = db.bookings.some(
    b => b.equipmentId === id && b.status === "active" && new Date(b.end) > now
  );
  if (hasFutureBooking) {
    throw new ConflictError("Cannot delete equipment with active bookings");
  }
  db.equipment = db.equipment.filter(e => e.id !== id);
  return item;
}

function changeStatus(db, id, newStatus) {
  const item = getEquipment(db, id);
  assertTransition(item.status, newStatus);
  item.status = newStatus;
  return item;
}

module.exports = {
  generateEquipmentId,
  listEquipment,
  getEquipment,
  searchEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  changeStatus
};
