const crypto = require("crypto");
const { AuthError, ForbiddenError } = require("./errors");

const ROLES = ["admin", "technician", "academic"];

const PERMISSIONS = {
  "equipment:view": ["admin", "technician", "academic"],
  "equipment:create": ["admin"],
  "equipment:update": ["admin"],
  "equipment:delete": ["admin"],
  "equipment:status": ["admin", "technician"],
  "booking:view": ["admin", "technician", "academic"],
  "booking:create": ["admin", "academic"],
  "booking:cancel_own": ["admin", "academic"],
  "booking:cancel_any": ["admin"],
  "fault:view": ["admin", "technician", "academic"],
  "fault:create": ["admin", "technician", "academic"],
  "fault:update": ["admin", "technician"],
  "maintenance:view": ["admin", "technician"],
  "maintenance:create": ["admin", "technician"],
  "maintenance:complete": ["admin", "technician"],
  "report:view": ["admin", "technician"]
};

function hashPassword(password, salt = crypto.randomBytes(8).toString("hex")) {
  const hash = crypto.createHash("sha256").update(salt + password).digest("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (typeof password !== "string" || typeof stored !== "string" || !stored.includes(":")) {
    return false;
  }
  const [salt] = stored.split(":");
  return hashPassword(password, salt) === stored;
}

function authenticate(users, username, password) {
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    throw new AuthError("Username and password are required");
  }
  const user = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new AuthError("Invalid username or password");
  }
  return { id: user.id, username: user.username, name: user.name, role: user.role };
}

function can(role, action) {
  const allowed = PERMISSIONS[action];
  if (!allowed) {
    return false;
  }
  return allowed.includes(role);
}

function requirePermission(user, action) {
  if (!user) {
    throw new AuthError();
  }
  if (!can(user.role, action)) {
    throw new ForbiddenError();
  }
  return true;
}

module.exports = { ROLES, PERMISSIONS, hashPassword, verifyPassword, authenticate, can, requirePermission };
