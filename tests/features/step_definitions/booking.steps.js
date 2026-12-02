const { Given, When, Then } = require("@cucumber/cucumber");
const assert = require("assert");

function slot(day, from, to) {
  return { start: `${day}T${from}:00.000Z`, end: `${day}T${to}:00.000Z` };
}

async function book(world, username, equipmentId, day, from, to) {
  world.response = await world.users[username].post("/api/bookings").send({ equipmentId, ...slot(day, from, to) });
  if (world.response.status === 201) {
    world.lastBookingId = world.response.body.id;
  }
}

Given(/^"([^"]*)" has booked "([^"]*)" on "([^"]*)" from "([^"]*)" to "([^"]*)"$/, async function (username, equipmentId, day, from, to) {
  await book(this, username, equipmentId, day, from, to);
  assert.strictEqual(this.response.status, 201);
});

Given(/^"([^"]*)" sets "([^"]*)" to "([^"]*)"$/, async function (username, equipmentId, status) {
  const response = await this.users[username].patch(`/api/equipment/${equipmentId}/status`).send({ status });
  assert.strictEqual(response.status, 200);
});

When(/^"([^"]*)" books "([^"]*)" on "([^"]*)" from "([^"]*)" to "([^"]*)"$/, async function (username, equipmentId, day, from, to) {
  await book(this, username, equipmentId, day, from, to);
});

When(/^"([^"]*)" cancels their latest booking$/, async function (username) {
  this.response = await this.users[username].patch(`/api/bookings/${this.lastBookingId}/cancel`);
  assert.strictEqual(this.response.status, 200);
});

When(/^"([^"]*)" tries to cancel that booking$/, async function (username) {
  this.response = await this.users[username].patch(`/api/bookings/${this.lastBookingId}/cancel`);
});

Then(/^the booking is accepted$/, function () {
  assert.strictEqual(this.response.status, 201);
});

Then(/^the booking is rejected with "([^"]*)"$/, function (message) {
  assert(this.response.status >= 400, "Expected an error response");
  assert.strictEqual(this.response.body.error, message);
});

Then(/^"([^"]*)" has (\d+) active bookings?$/, function (equipmentId, count) {
  const active = this.store.load().bookings.filter(b => b.equipmentId === equipmentId && b.status === "active");
  assert.strictEqual(active.length, parseInt(count, 10));
});