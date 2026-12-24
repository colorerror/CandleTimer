const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { resolveDark } = require("./theme"),
  { normalize } = require("./config");
test("manual themes override OS and system mode follows OS", () => {
  assert.equal(resolveDark({ theme: "light" }, true), false);
  assert.equal(resolveDark({ theme: "dark" }, false), true);
  assert.equal(resolveDark({ theme: "system" }, true), true);
  assert.equal(resolveDark({ theme: "system" }, false), false);
});
test("scheduled dark theme crosses midnight with exact boundaries", () => {
  const c = { theme: "schedule", darkStart: "18:00", darkEnd: "07:00" };
  for (const [h, m, expected] of [
    [17, 59, false],
    [18, 0, true],
    [23, 59, true],
    [0, 0, true],
    [6, 59, true],
    [7, 0, false],
  ])
    assert.equal(resolveDark(c, false, new Date(2026, 11, 24, h, m)), expected);
});
test("schedule handles same-day ranges and persisted validation", () => {
  const c = {
    theme: "schedule",
    darkStart: "09:00",
    darkEnd: "17:00",
    rules: [],
  };
  assert.equal(resolveDark(c, false, new Date(2026, 11, 24, 12)), true);
  assert.equal(resolveDark(c, false, new Date(2026, 11, 24, 18)), false);
  assert.equal(normalize(c).theme, "schedule");
  assert.throws(() => normalize({ ...c, darkEnd: "09:00" }));
  assert.throws(() => normalize({ ...c, darkEnd: "30:00" }));
});
