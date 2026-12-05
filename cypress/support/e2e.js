require("cypress-axe");

beforeEach(() => {
  cy.request("POST", "/api/test/reset");
});

Cypress.Commands.add("login", (username, password) => {
  cy.visit("/");
  cy.get("[data-cy=login-username]").type(username);
  cy.get("[data-cy=login-password]").type(password);
  cy.get("[data-cy=login-submit]").click();
});