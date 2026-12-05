function slot(daysAhead, hour, minute) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, minute, 0, 0);
  const pad = number => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function bookEquipment(equipmentId, start, end) {
  cy.get("[data-cy=nav-bookings]").click();
  cy.get("[data-cy=booking-equipment]").type(equipmentId);
  cy.get("[data-cy=booking-start]").type(start);
  cy.get("[data-cy=booking-end]").type(end);
  cy.get("[data-cy=booking-submit]").click();
}

describe("Booking journey", () => {
  it("rejects an invalid login and keeps the user on the login form", () => {
    cy.login("academic", "wrongpassword");
    cy.get("[data-cy=message]").should("contain", "Invalid username or password");
    cy.get("[data-cy=login-form]").should("be.visible");
  });

  it("lets an academic book available equipment", () => {
    cy.login("academic", "academic123");
    bookEquipment("EQ-003", slot(1, 10, 0), slot(1, 12, 0));
    cy.get("[data-cy=message]").should("contain", "Booking confirmed");
    cy.contains("[data-cy=booking-row]", "BK-0004")
      .find("[data-cy=booking-status]")
      .should("have.text", "active");
  });

  it("shows an error when the slot is already booked", () => {
    cy.login("academic2", "academic123");
    bookEquipment("EQ-002", slot(1, 10, 0), slot(1, 11, 0));
    cy.get("[data-cy=message]").should("contain", "Equipment is already booked for this time");
  });

  it("shows an error when the booking is shorter than 30 minutes", () => {
    cy.login("academic", "academic123");
    bookEquipment("EQ-003", slot(1, 10, 0), slot(1, 10, 15));
    cy.get("[data-cy=message]").should("contain", "Booking must be at least 30 minutes");
  });

  it("shows an error when the equipment is under maintenance", () => {
    cy.login("academic", "academic123");
    bookEquipment("EQ-004", slot(1, 10, 0), slot(1, 12, 0));
    cy.get("[data-cy=message]").should("contain", "Equipment is under maintenance and cannot be booked");
  });

  it("lets an academic cancel their own booking", () => {
    cy.login("academic", "academic123");
    bookEquipment("EQ-003", slot(1, 10, 0), slot(1, 12, 0));
    cy.contains("[data-cy=booking-row]", "BK-0004")
      .find("[data-cy=cancel-booking]")
      .click();
    cy.get("[data-cy=message]").should("contain", "Booking cancelled");
    cy.contains("[data-cy=booking-row]", "BK-0004")
      .find("[data-cy=booking-status]")
      .should("have.text", "cancelled");
  });

  it("hides admin controls from an academic", () => {
    cy.login("academic", "academic123");
    cy.get("[data-cy=equipment-form]").should("not.be.visible");
    cy.get("[data-cy=delete-equipment]").should("not.exist");
    cy.get("[data-cy=status-select]").should("not.exist");
  });
});