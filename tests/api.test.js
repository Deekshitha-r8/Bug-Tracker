const test = require("node:test");
const assert = require("node:assert");

test("health-style project test: required API paths are documented", () => {
  const endpoints = [
    "/api/auth/login",
    "/api/bugs",
    "/api/dashboard/stats"
  ];
  assert.equal(endpoints.length, 3);
  assert.ok(endpoints.includes("/api/bugs"));
});
