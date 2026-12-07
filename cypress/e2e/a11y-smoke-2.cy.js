describe("Accessibility checks for faults, maintenance, and reports", () => {
  it("checks the Faults page for accessibility violations", () => {
    cy.login("academic", "academic123");
    cy.get("[data-cy=current-user]").should("contain", "(academic)");
    cy.get("[data-cy=nav-faults]").click();

    cy.get("[data-cy=fault-form]").should("be.visible");
    cy.get("[data-cy=fault-row]").should("be.visible");

    cy.injectAxe();
    cy.checkA11y("#tab-faults");
  });

  it("checks the Maintenance page for accessibility violations", () => {
    cy.login("tech", "tech123");
    cy.get("[data-cy=current-user]").should("contain", "(technician)");
    cy.get("[data-cy=nav-maintenance]").click();

    cy.get("[data-cy=maintenance-form]").should("be.visible");
    cy.get("[data-cy=maintenance-row]").should("be.visible");

    cy.injectAxe();
    cy.checkA11y("#tab-maintenance");
  });

  it("checks the Reports page for accessibility violations", () => {
    cy.login("tech", "tech123");
    cy.get("[data-cy=current-user]").should("contain", "(technician)");
    cy.get("[data-cy=nav-reports]").click();

    cy.get("[data-cy=report-availability]").should("be.visible");
    cy.get("[data-cy=report-maintenance]").should("be.visible");

    cy.injectAxe();
    cy.checkA11y("#tab-reports");
  });
});