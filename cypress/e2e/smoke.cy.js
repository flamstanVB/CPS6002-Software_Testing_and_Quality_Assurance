describe("Q3 setup smoke test", () => {
  it("shows the login form", () => {
    cy.visit("/");
    cy.get("[data-cy=login-form]").should("be.visible");
  });

  it("logs in as admin and shows the user bar", () => {
    cy.login("admin", "admin123");
    cy.get("[data-cy=current-user]").should("contain", "admin");
  });
});