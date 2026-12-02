const { Given, Before, After } = require("@cucumber/cucumber");
const request = require("supertest");
const { setupTestApp, cleanup } = require("../../IntegrationTesting/helpers/testApp");

const PASSWORDS = {
  admin: "admin123",
  tech: "tech123",
  academic: "academic123",
  academic2: "academic123"
};

Before(function () {
  const { app, store, dbPath } = setupTestApp();
  this.app = app;
  this.store = store;
  this.dbPath = dbPath;
  this.users = {};
});

After(function () {
  cleanup(this.dbPath);
});

Given(/^"([^"]*)" is logged in$/, async function (username) {
  const agent = request.agent(this.app);
  await agent.post("/api/login").send({ username, password: PASSWORDS[username] });
  this.users[username] = agent;
});