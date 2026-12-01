const request = require("supertest");
const { setupTestApp, loginAs, cleanup } = require("./helpers/testApp");

let app;
let store;
let dbPath;

const newBooking = { equipmentId: "EQ-003", start: "2026-12-06T10:00:00.000Z", end: "2026-12-06T12:00:00.000Z" };

beforeEach(() => {
  ({ app, store, dbPath } = setupTestApp());
});

afterEach(() => {
  cleanup(dbPath);
});

describe("Bookings API - authentication and permissions", () => {
  test("not logged in cannot create a booking (401)", async () => {
    const response = await request(app).post("/api/bookings").send(newBooking);
    expect(response.status).toBe(401);
  });

  test("academic creates a booking (201) and it is saved to the database", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.post("/api/bookings").send(newBooking);
    expect(response.status).toBe(201);
    expect(response.body.username).toBe("academic");
    expect(store.load().bookings.find(b => b.id === response.body.id).status).toBe("active");
  });

  test("technician cannot create a booking (403) and nothing is saved", async () => {
    const technician = await loginAs(app, "technician");
    expect((await technician.post("/api/bookings").send(newBooking)).status).toBe(403);
    expect(store.load().bookings.length).toBe(3);
  });

  test("academic only sees their own bookings", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.get("/api/bookings");
    expect(response.status).toBe(200);
    expect(response.body.length).toBe(2);
    expect(response.body.every(b => b.username === "academic")).toBe(true);
  });

  test("admin sees all bookings", async () => {
    const admin = await loginAs(app, "admin");
    expect((await admin.get("/api/bookings")).body.length).toBe(3);
  });
});

describe("Bookings API - business rules through the API", () => {
  test("double booking by a different user returns 409 and only one is saved", async () => {
    const academic = await loginAs(app, "academic");
    const academic2 = await loginAs(app, "academic2");
    await academic.post("/api/bookings").send(newBooking);
    const response = await academic2.post("/api/bookings").send(newBooking);
    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Equipment is already booked for this time");
    expect(store.load().bookings.length).toBe(4);
  });

  test("booking in the past (fixed clock) returns 400", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.post("/api/bookings").send({ equipmentId: "EQ-003", start: "2026-11-30T10:00:00.000Z", end: "2026-11-30T12:00:00.000Z" });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Booking cannot start in the past");
  });

  test("booking unknown equipment returns 404", async () => {
    const academic = await loginAs(app, "academic");
    const response = await academic.post("/api/bookings").send({ ...newBooking, equipmentId: "EQ-999" });
    expect(response.status).toBe(404);
  });
});

describe("Bookings API - integration with equipment status", () => {
  test("after a technician sets equipment under maintenance, an academic cannot book it (409)", async () => {
    const technician = await loginAs(app, "technician");
    const academic = await loginAs(app, "academic");
    await technician.patch("/api/equipment/EQ-003/status").send({ status: "under_maintenance" });
    const response = await academic.post("/api/bookings").send(newBooking);
    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Equipment is under maintenance and cannot be booked");
  });

  test("an admin cannot delete equipment that has just been booked (409)", async () => {
    const academic = await loginAs(app, "academic");
    const admin = await loginAs(app, "admin");
    await academic.post("/api/bookings").send(newBooking);
    const response = await admin.delete("/api/equipment/EQ-003");
    expect(response.status).toBe(409);
    expect(store.load().equipment.find(e => e.id === "EQ-003").id).toBe("EQ-003");
  });
});

describe("Bookings API - cancelling", () => {
  test("academic cancels their own booking and the change is saved", async () => {
    const academic = await loginAs(app, "academic");
    const created = await academic.post("/api/bookings").send(newBooking);
    const response = await academic.patch(`/api/bookings/${created.body.id}/cancel`);
    expect(response.status).toBe(200);
    expect(store.load().bookings.find(b => b.id === created.body.id).status).toBe("cancelled");
  });

  test("academic cannot cancel another user's booking (403) and it stays active", async () => {
    const academic2 = await loginAs(app, "academic2");
    const response = await academic2.patch("/api/bookings/BK-0001/cancel");
    expect(response.status).toBe(403);
    expect(store.load().bookings.find(b => b.id === "BK-0001").status).toBe("active");
  });

  test("admin can cancel another user's booking", async () => {
    const admin = await loginAs(app, "admin");
    expect((await admin.patch("/api/bookings/BK-0001/cancel")).status).toBe(200);
  });

  test("a cancelled slot can be booked again by someone else", async () => {
    const academic = await loginAs(app, "academic");
    const academic2 = await loginAs(app, "academic2");
    const created = await academic.post("/api/bookings").send(newBooking);
    await academic.patch(`/api/bookings/${created.body.id}/cancel`);
    expect((await academic2.post("/api/bookings").send(newBooking)).status).toBe(201);
  });

  test("cancelling an unknown booking returns 404", async () => {
    const admin = await loginAs(app, "admin");
    expect((await admin.patch("/api/bookings/BK-9999/cancel")).status).toBe(404);
  });
});