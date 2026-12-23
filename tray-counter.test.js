const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { traySeconds } = require("./tray-counter");
test("tray clamps above 99 seconds, counts down inside minute, pauses statically", () => {
  assert.equal(traySeconds([{ due: 120000 }], false, 0), 99);
  assert.equal(traySeconds([{ due: 120000 }], false, 61000), 59);
  assert.equal(traySeconds([{ due: 120000 }], false, 119001), 1);
  assert.equal(traySeconds([{ due: 120000 }], true, 0), null);
  assert.equal(traySeconds([], false, 0), null);
  assert.equal(traySeconds([{ due: 120000 }, { due: 20000 }], false, 0), 20);
});
