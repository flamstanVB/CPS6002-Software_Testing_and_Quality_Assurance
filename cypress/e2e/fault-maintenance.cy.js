describe("Fault and maintenance journey", () => {
  it("returns faulty equipment to service after a technician completes the repair", () => {
    const equipmentId = "EQ-001";
    const equipmentRow = `[data-cy=equipment-row][data-id="${equipmentId}"]`;
    const faultDescription = "Microscope power supply failed during setup";
    const maintenanceTask = "Replace microscope power supply";

    cy.login("academic", "academic123");
    cy.get("[data-cy=current-user]").should("contain", "(academic)");
    cy.get(equipmentRow)
      .find("[data-cy=equipment-status]")
      .should("have.text", "available");

    cy.get("[data-cy=nav-faults]").click();
    cy.get("[data-cy=fault-equipment]").type(equipmentId);
    cy.get("[data-cy=fault-severity]").select("high");
    cy.get("[data-cy=fault-description]").type(faultDescription);
    cy.get("[data-cy=fault-submit]").click();

    cy.get("[data-cy=message]").should("contain", "Fault reported");
    cy.contains("[data-cy=fault-row]", faultDescription)
      .find("[data-cy=fault-status]")
      .should("have.text", "open");

    cy.get("[data-cy=nav-equipment]").click();
    cy.get(equipmentRow)
      .find("[data-cy=equipment-status]")
      .should("have.text", "out of service");

    cy.get("[data-cy=logout]").click();
    cy.get("[data-cy=login-form]").should("be.visible");
    cy.login("tech", "tech123");
    cy.get("[data-cy=current-user]").should("contain", "(technician)");

    cy.get("[data-cy=nav-maintenance]").click();
    cy.get("[data-cy=maintenance-equipment]").type(equipmentId);
    cy.get("[data-cy=maintenance-task]").type(maintenanceTask);
    cy.get("[data-cy=maintenance-date]").type("2026-12-20");
    cy.get("[data-cy=maintenance-technician]").select("tech");
    cy.get("[data-cy=maintenance-submit]").click();

    cy.get("[data-cy=message]").should("contain", "Maintenance scheduled");
    cy.contains("[data-cy=maintenance-row]", maintenanceTask)
      .should("contain", equipmentId)
      .find("[data-cy=complete-maintenance]")
      .should("be.visible");

    cy.get("[data-cy=nav-equipment]").click();
    cy.get(equipmentRow)
      .find("[data-cy=status-select]")
      .select("under_maintenance");

    cy.get(equipmentRow)
      .find("[data-cy=equipment-status]")
      .should("have.text", "under maintenance");

    cy.get("[data-cy=nav-maintenance]").click();
    cy.contains("[data-cy=maintenance-row]", maintenanceTask)
      .find("[data-cy=complete-maintenance]")
      .click();

    cy.contains("[data-cy=maintenance-row]", maintenanceTask)
      .find("[data-cy=maintenance-state]")
      .should("have.text", "Completed");

    cy.get("[data-cy=nav-faults]").click();
    cy.contains("[data-cy=fault-row]", faultDescription)
      .find("[data-cy=fault-resolved]")
      .click();

    cy.contains("[data-cy=fault-row]", faultDescription)
      .find("[data-cy=fault-status]")
      .should("have.text", "resolved");

    cy.get("[data-cy=nav-equipment]").click();
    cy.get(equipmentRow)
      .find("[data-cy=equipment-status]")
      .should("have.text", "available");
  });

  it("shows a validation error and does not list the rejected fault after reload", () => {
    const shortDescription = "Bad plug";

    cy.login("academic", "academic123");
    cy.get("[data-cy=current-user]").should("contain", "(academic)");

    cy.get("[data-cy=nav-faults]").click();
    cy.get("[data-cy=fault-equipment]").type("EQ-001");
    cy.get("[data-cy=fault-severity]").select("low");
    cy.get("[data-cy=fault-description]").type(shortDescription);
    cy.get("[data-cy=fault-submit]").click();

    cy.get("[data-cy=message]")
      .should("be.visible")
      .and("contain", "Description must be between 10 and 500 characters");

    cy.reload();
    cy.get("[data-cy=current-user]").should("contain", "(academic)");
    cy.get("[data-cy=nav-faults]").click();
    cy.get("[data-cy=fault-row]").should("be.visible");
    cy.get("[data-cy=fault-table]").should("not.contain", shortDescription);
  });

  it("hides Maintenance and Reports from a signed-in academic", () => {
    cy.login("academic", "academic123");
    cy.get("[data-cy=current-user]").should("contain", "(academic)");

    cy.get("[data-cy=nav-faults]").should("be.visible");
    cy.get("[data-cy=nav-maintenance]").should("not.be.visible");
    cy.get("[data-cy=nav-reports]").should("not.be.visible");
  });
});