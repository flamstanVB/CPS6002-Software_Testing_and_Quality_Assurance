const { createStore } = require("./store");
const { hashPassword } = require("./auth");

function buildSeed(now = new Date()) {
  const day = 86400000;
  const at = (days, hour) => {
    const d = new Date(now.getTime() + days * day);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  return {
    users: [
      { id: 1, username: "admin", name: "Alex Admin", role: "admin", passwordHash: hashPassword("admin123") },
      { id: 2, username: "tech", name: "Taylor Tech", role: "technician", passwordHash: hashPassword("tech123") },
      { id: 3, username: "tech2", name: "Sam Spanner", role: "technician", passwordHash: hashPassword("tech123") },
      { id: 4, username: "academic", name: "Dr Jordan Lee", role: "academic", passwordHash: hashPassword("academic123") },
      { id: 5, username: "academic2", name: "Dr Casey Moore", role: "academic", passwordHash: hashPassword("academic123") }
    ],
    equipment: [
      { id: "EQ-001", name: "Optical Microscope", description: "Compound microscope, 40x-1000x", location: "Lab A1", status: "available" },
      { id: "EQ-002", name: "Centrifuge", description: "Benchtop centrifuge, 15000 rpm", location: "Lab A1", status: "booked" },
      { id: "EQ-003", name: "Oscilloscope", description: "4-channel digital oscilloscope", location: "Lab B2", status: "available" },
      { id: "EQ-004", name: "3D Printer", description: "FDM printer, 220mm build plate", location: "Maker Lab", status: "under_maintenance" },
      { id: "EQ-005", name: "Spectrophotometer", description: "UV-Vis spectrophotometer", location: "Lab A2", status: "available" },
      { id: "EQ-006", name: "Fume Hood", description: "Ducted chemical fume hood", location: "Lab C1", status: "out_of_service" },
      { id: "EQ-007", name: "Soldering Station", description: "Temperature controlled station", location: "Lab B2", status: "available" },
      { id: "EQ-008", name: "VR Headset", description: "Standalone VR headset for HCI studies", location: "Computing Lab", status: "available" },
      { id: "EQ-009", name: "PCR Machine", description: "Thermal cycler, 96 wells", location: "Lab A2", status: "available" },
      { id: "EQ-010", name: "Laser Cutter", description: "CO2 laser cutter, 60W", location: "Maker Lab", status: "available" }
    ],
    bookings: [
      { id: "BK-0001", equipmentId: "EQ-002", start: at(1, 9), end: at(1, 12), purpose: "Cell sample prep", userId: 4, username: "academic", status: "active", createdAt: now.toISOString() },
      { id: "BK-0002", equipmentId: "EQ-001", start: at(2, 10), end: at(2, 11), purpose: "Teaching demo", userId: 5, username: "academic2", status: "active", createdAt: now.toISOString() },
      { id: "BK-0003", equipmentId: "EQ-003", start: at(3, 13), end: at(3, 15), purpose: "Signals practical", userId: 4, username: "academic", status: "cancelled", createdAt: now.toISOString() }
    ],
    faults: [
      { id: "FT-0001", equipmentId: "EQ-006", description: "Extraction fan not spinning, alarm sounding", severity: "high", status: "open", reportedBy: "academic", reportedAt: at(-2, 10) },
      { id: "FT-0002", equipmentId: "EQ-004", description: "Nozzle clogging after ten minutes of printing", severity: "medium", status: "in_progress", reportedBy: "tech", reportedAt: at(-5, 14) },
      { id: "FT-0003", equipmentId: "EQ-007", description: "Stand is slightly loose on the bench", severity: "low", status: "resolved", reportedBy: "academic2", reportedAt: at(-10, 9), resolvedAt: at(-8, 9) }
    ],
    maintenance: [
      { id: "MT-0001", equipmentId: "EQ-004", task: "Replace nozzle and recalibrate bed", scheduledDate: at(-3, 9), technician: "tech", completed: false, completedAt: null },
      { id: "MT-0002", equipmentId: "EQ-005", task: "Annual lamp calibration", scheduledDate: at(7, 9), technician: "tech2", completed: false, completedAt: null },
      { id: "MT-0003", equipmentId: "EQ-010", task: "Clean lens and mirrors", scheduledDate: at(-14, 9), technician: "tech", completed: true, completedAt: at(-14, 12) }
    ]
  };
}

function seed(filePath) {
  const store = createStore(filePath);
  const db = buildSeed();
  store.save(db);
  return db;
}

if (require.main === module) {
  seed();
  console.log("Database seeded at data/db.json");
}

module.exports = { buildSeed, seed };
