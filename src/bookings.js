const { ConflictError, ForbiddenError, NotFoundError, ValidationError } = require("./errors");
const { validateBookingInput } = require("./validation");
const { isBookable } = require("./status");
const { getEquipment } = require("./equipment");
const { can } = require("./auth");

function overlaps(startA, endA, startB, endB) {
  return new Date(startA) < new Date(endB) && new Date(startB) < new Date(endA);
}

function findConflicts(bookings, equipmentId, start, end, ignoreId = null) {
  return bookings.filter(
    b =>
      b.equipmentId === equipmentId &&
      b.status === "active" &&
      b.id !== ignoreId &&
      overlaps(start, end, b.start, b.end)
  );
}

function nextBookingId(bookings) {
  const numbers = bookings.map(b => parseInt(String(b.id).replace("BK-", ""), 10)).filter(n => !Number.isNaN(n));
  const next = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
  return `BK-${String(next).padStart(4, "0")}`;
}

function createBooking(db, input, user, now = new Date()) {
  const data = validateBookingInput(input, now);
  const equipment = getEquipment(db, data.equipmentId);
  if (!isBookable(equipment.status)) {
    throw new ConflictError(`Equipment is ${equipment.status.replace(/_/g, " ")} and cannot be booked`);
  }
  if (findConflicts(db.bookings, data.equipmentId, data.start, data.end).length > 0) {
    throw new ConflictError("Equipment is already booked for this time");
  }
  const booking = {
    id: nextBookingId(db.bookings),
    ...data,
    userId: user.id,
    username: user.username,
    status: "active",
    createdAt: now.toISOString()
  };
  db.bookings.push(booking);
  return booking;
}

function listBookings(db, user) {
  if (user.role === "academic") {
    return db.bookings.filter(b => b.userId === user.id);
  }
  return [...db.bookings];
}

function cancelBooking(db, bookingId, user, now = new Date()) {
  const booking = db.bookings.find(b => b.id === bookingId);
  if (!booking) {
    throw new NotFoundError(`Booking ${bookingId} not found`);
  }
  const isOwner = booking.userId === user.id;
  if (!can(user.role, "booking:cancel_any") && !(isOwner && can(user.role, "booking:cancel_own"))) {
    throw new ForbiddenError("You can only cancel your own bookings");
  }
  if (booking.status !== "active") {
    throw new ValidationError("Booking is already cancelled");
  }
  if (new Date(booking.end) <= now) {
    throw new ValidationError("Cannot cancel a booking that has already finished");
  }
  booking.status = "cancelled";
  return booking;
}

module.exports = { overlaps, findConflicts, nextBookingId, createBooking, listBookings, cancelBooking };
