const {
  authenticate,
  can,
  hashPassword,
  requirePermission,
  verifyPassword,
} = require("../../src/auth");
const { AuthError, ForbiddenError } = require("../../src/errors");
const { createHash } = require("node:crypto");

const password = "synthetic-example";
const salt = "fixed-test-salt";
const stored = `${salt}:${createHash("sha256").update(salt + password).digest("hex")}`;
const user = {
  id: 1,
  username: "test-academic",
  name: "Test Academic",
  role: "academic",
  passwordHash: stored,
};

describe("can", () => {
  const roles = ["admin", "technician", "academic"];

  test.each([
    ["equipment:view", [true, true, true]],
    ["equipment:create", [true, false, false]],
    ["equipment:update", [true, false, false]],
    ["equipment:delete", [true, false, false]],
    ["equipment:status", [true, true, false]],
    ["booking:view", [true, true, true]],
    ["booking:create", [true, false, true]],
    ["booking:cancel_own", [true, false, true]],
    ["booking:cancel_any", [true, false, false]],
    ["fault:view", [true, true, true]],
    ["fault:create", [true, true, true]],
    ["fault:update", [true, true, false]],
    ["maintenance:view", [true, true, false]],
    ["maintenance:create", [true, true, false]],
    ["maintenance:complete", [true, true, false]],
    ["report:view", [true, true, false]],
    ["unknown:action", [false, false, false]],
  ])("checks permissions for %s", (action, expected) => {
    expect(roles.map((role) => can(role, action))).toEqual(expected);
  });

  test("denies an unknown role", () => {
    expect(can("guest", "equipment:view")).toBe(false);
  });
});

describe("requirePermission", () => {
  test("allows an authenticated user with the required role", () => {
    expect(requirePermission(user, "booking:create")).toBe(true);
  });

  test("requires an authenticated user", () => {
    expect(() => requirePermission(null, "equipment:view")).toThrow(AuthError);
  });

  test("forbids an authenticated user without the required role", () => {
    expect(() => requirePermission(user, "equipment:delete")).toThrow(ForbiddenError);
  });
});

describe("verifyPassword", () => {
  test("accepts a password matching the stored digest", () => {
    expect(verifyPassword(password, stored)).toBe(true);
  });

  test.each([
    ["different-password", stored],
    [42, stored],
    [password, null],
    [password, "missing-delimiter"],
    [password, "fixed-test-salt:wrong-digest"],
  ])("rejects an invalid password or stored value %#", (candidate, hash) => {
    expect(verifyPassword(candidate, hash)).toBe(false);
  });
});

describe("authenticate", () => {
  test("normalises the username and returns the public user fields", () => {
    expect(authenticate([user], " TEST-ACADEMIC ", password)).toEqual({
      id: 1,
      username: "test-academic",
      name: "Test Academic",
      role: "academic",
    });
  });

  test.each([
    ["", password],
    [user.username, ""],
    [null, password],
    [user.username, 1],
  ])("requires a username and password for invalid input %#", (username, candidate) => {
    expect(() => authenticate([user], username, candidate))
      .toThrow("Username and password are required");
  });

  test.each([
    ["unknown-user", password],
    [user.username, "wrong-password"],
  ])("returns the same error for invalid credentials %#", (username, candidate) => {
    const login = () => authenticate([user], username, candidate);
    expect(login).toThrow(AuthError);
    expect(login).toThrow("Invalid username or password");
  });
});

describe("hashPassword", () => {
  test("verifies a password hashed with a generated salt", () => {
    const storedHash = hashPassword(password);

    expect(verifyPassword(password, storedHash)).toBe(true);
  });
});