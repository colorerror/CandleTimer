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

const { macTrayTitle } = require("./tray-counter");
test("Mac menu bar shows full minutes and seconds with stable empty state", () => {
  assert.equal(macTrayTitle([{ due: 300000 }], false, 0), "05:00");
  assert.equal(macTrayTitle([{ due: 300000 }], false, 1000), "04:59");
  assert.equal(macTrayTitle([{ due: 60000 }], false, 1000), "00:59");
  assert.equal(
    macTrayTitle([{ due: 300000 }, { due: 20000 }], false, 0),
    "00:20",
  );
  assert.equal(macTrayTitle([{ due: 300000 }], true, 0), "--:--");
  assert.equal(macTrayTitle([], false, 0), "--:--");
  assert.equal(macTrayTitle([{ due: 0 }], false, 1000), "00:00");
  assert.equal(macTrayTitle([{ due: 7200000 }], false, 0), "120:00");
});
