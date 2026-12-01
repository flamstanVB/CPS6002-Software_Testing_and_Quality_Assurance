const fs = require("fs");
const os = require("os");
const path = require("path");
const request = require("supertest");
const { createApp } = require("../../../server");
const { createStore } = require("../../../src/store");
const { buildSeed } = require("../../../src/seed");

const NOW = new Date("2026-12-01T09:00:00.000Z");

const USERS = {
  admin: { username: "admin", password: "admin123" },
  technician: { username: "tech", password: "tech123" },
  academic: { username: "academic", password: "academic123" },
  academic2: { username: "academic2", password: "academic123" }
};

function setupTestApp() {
  const dbPath = path.join(os.tmpdir(), `lab-test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
  const store = createStore(dbPath);
  store.save(buildSeed(NOW));
  const app = createApp({ dbPath, clock: () => NOW });
  return { app, store, dbPath };
}

async function loginAs(app, role) {
  const agent = request.agent(app);
  await agent.post("/api/login").send(USERS[role]).expect(200);
  return agent;
}

function cleanup(dbPath) {
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }
}

module.exports = { NOW, USERS, setupTestApp, loginAs, cleanup };