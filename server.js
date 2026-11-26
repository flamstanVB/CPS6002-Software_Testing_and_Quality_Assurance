const express = require("express");
const session = require("express-session");
const path = require("path");
const { createStore } = require("./src/store");
const { seed } = require("./src/seed");
const { AppError } = require("./src/errors");
const auth = require("./src/auth");
const equipment = require("./src/equipment");
const bookings = require("./src/bookings");
const faults = require("./src/faults");
const maintenance = require("./src/maintenance");
const reports = require("./src/reports");

function createApp({ dbPath, clock = () => new Date() } = {}) {
  const store = createStore(dbPath);
  const app = express();

  app.use(express.json());
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "dev-only-secret",
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: "lax" }
    })
  );
  app.use(express.static(path.join(__dirname, "public")));

  const handle = (permission, fn, { write = false } = {}) => (req, res, next) => {
    try {
      if (permission) {
        auth.requirePermission(req.session.user, permission);
      }
      const db = store.load();
      const result = fn(db, req, clock());
      if (write) {
        store.save(db);
      }
      res.status(write && req.method === "POST" ? 201 : 200).json(result);
    } catch (err) {
      next(err);
    }
  };

  app.post("/api/login", (req, res, next) => {
    try {
      const db = store.load();
      const user = auth.authenticate(db.users, req.body.username, req.body.password);
      req.session.user = user;
      res.json(user);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/logout", (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get("/api/me", (req, res, next) => {
    try {
      auth.requirePermission(req.session.user, "equipment:view");
      res.json(req.session.user);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/technicians", handle("maintenance:view", db =>
    db.users.filter(u => u.role === "technician").map(u => ({ username: u.username, name: u.name }))
  ));

  app.get("/api/equipment", handle("equipment:view", (db, req) => equipment.searchEquipment(db, req.query)));
  app.get("/api/equipment/:id", handle("equipment:view", (db, req) => equipment.getEquipment(db, req.params.id)));
  app.post("/api/equipment", handle("equipment:create", (db, req) => equipment.createEquipment(db, req.body), { write: true }));
  app.put("/api/equipment/:id", handle("equipment:update", (db, req) => equipment.updateEquipment(db, req.params.id, req.body), { write: true }));
  app.delete("/api/equipment/:id", handle("equipment:delete", (db, req, now) => equipment.deleteEquipment(db, req.params.id, now), { write: true }));
  app.patch("/api/equipment/:id/status", handle("equipment:status", (db, req) => equipment.changeStatus(db, req.params.id, req.body.status), { write: true }));

  app.get("/api/bookings", handle("booking:view", (db, req) => bookings.listBookings(db, req.session.user)));
  app.post("/api/bookings", handle("booking:create", (db, req, now) => bookings.createBooking(db, req.body, req.session.user, now), { write: true }));
  app.patch("/api/bookings/:id/cancel", handle("booking:view", (db, req, now) => bookings.cancelBooking(db, req.params.id, req.session.user, now), { write: true }));

  app.get("/api/faults", handle("fault:view", (db, req) => faults.listFaults(db, req.query)));
  app.post("/api/faults", handle("fault:create", (db, req, now) => faults.reportFault(db, req.body, req.session.user, now), { write: true }));
  app.patch("/api/faults/:id/status", handle("fault:update", (db, req, now) => faults.updateFaultStatus(db, req.params.id, req.body.status, now), { write: true }));

  app.get("/api/maintenance", handle("maintenance:view", (db, req, now) => maintenance.listMaintenance(db, now)));
  app.get("/api/maintenance/overdue", handle("maintenance:view", (db, req, now) => maintenance.getOverdueMaintenance(db, now)));
  app.post("/api/maintenance", handle("maintenance:create", (db, req) => maintenance.scheduleMaintenance(db, req.body), { write: true }));
  app.patch("/api/maintenance/:id/complete", handle("maintenance:complete", (db, req, now) => maintenance.completeMaintenance(db, req.params.id, now), { write: true }));

  app.get("/api/reports/summary", handle("report:view", (db, req, now) => reports.buildSummary(db, now)));

  app.post("/api/test/reset", (req, res) => {
    if (process.env.NODE_ENV === "production") {
      return res.status(404).json({ error: "Not found" });
    }
    seed(store.filePath);
    res.json({ ok: true });
  });

  app.use("/api", (req, res) => res.status(404).json({ error: "Endpoint not found" }));

  app.use((err, req, res, next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({ error: err.message });
    }
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid JSON" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  });

  return app;
}

if (require.main === module) {
  const store = createStore();
  const fs = require("fs");
  if (!fs.existsSync(store.filePath)) {
    seed(store.filePath);
  }
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`Lab system running on http://localhost:${port}`));
}

module.exports = { createApp };
