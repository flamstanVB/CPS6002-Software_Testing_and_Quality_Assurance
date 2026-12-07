describe("Accessibility checks for login, equipment and bookings", () => {
  it("has no violations on the login page", () => {
    cy.visit("/");
    cy.get("[data-cy=login-form]").should("be.visible");
    cy.injectAxe();
    cy.checkA11y();
  });

  it("has no violations when a login error is shown, and the error is announced", () => {
    cy.login("academic", "wrongpassword");
    cy.get("[data-cy=message]").should("be.visible").and("have.attr", "role", "alert");
    cy.injectAxe();
    cy.checkA11y();
  });

  it("has no violations on the full equipment page for an academic", () => {
    cy.login("academic", "academic123");
    cy.get("[data-cy=equipment-row]").should("have.length", 10);
    cy.injectAxe();
    cy.checkA11y();
  });

  it("has no violations on the full equipment page for an admin, including the admin form", () => {
    cy.login("admin", "admin123");
    cy.get("[data-cy=equipment-form]").should("be.visible");
    cy.get("[data-cy=status-select]").should("have.length", 10);
    cy.injectAxe();
    cy.checkA11y();
  });

  it("has no violations on the bookings page", () => {
    cy.login("academic", "academic123");
    cy.get("[data-cy=nav-bookings]").click();
    cy.get("[data-cy=booking-form]").should("be.visible");
    cy.injectAxe();
    cy.checkA11y();
  });
});