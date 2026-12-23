const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { deliveryOptions } = require("./delivery");
const { normalize } = require("./config");
const { tones, notes } = require("./sounds");
const config = {
  native: true,
  visual: true,
  flash: true,
  sound: true,
  volume: 80,
  session: {
    timezone: "Asia/Shanghai",
    allDay: true,
    breakEnabled: true,
    breakStart: "11:30",
    breakEnd: "13:00",
  },
};
test("lunch mutes only audio while keeping all visual channels", () => {
  assert.deepEqual(
    deliveryOptions(config, Date.parse("2026-12-23T04:00:00Z")),
    { native: true, window: true, flash: true, volume: 0 },
  );
  assert.equal(
    deliveryOptions(config, Date.parse("2026-12-23T05:00:00Z")).volume,
    80,
  );
});
test("quiet interval supports midnight and disabled state", () => {
  const c = {
    ...config,
    session: { ...config.session, breakStart: "23:30", breakEnd: "01:00" },
  };
  assert.equal(
    deliveryOptions(c, Date.parse("2026-12-23T16:00:00Z")).volume,
    0,
  );
  assert.equal(
    deliveryOptions(
      { ...c, session: { ...c.session, breakEnabled: false } },
      Date.parse("2026-12-23T16:00:00Z"),
    ).volume,
    80,
  );
});
test("all 28 sound options have valid, distinct synthesis patterns", () => {
  assert.equal(Object.keys(tones).length, 28);
  const signatures = new Set();
  for (const key of Object.keys(tones)) {
    const seq = notes(key);
    signatures.add(JSON.stringify(seq));
    for (const n of seq) {
      assert.ok(n.f > 0 && n.d > 0 && n.at >= 0);
      if (n.end) assert.ok(n.end > 0);
    }
  }
  assert.equal(signatures.size, 28);
});
test("built-in marker and extended flash colors survive saving", () => {
  for (const color of [
    "none",
    "blue",
    "white",
    "green",
    "red",
    "amber",
    "violet",
    "cyan",
    "pink",
  ]) {
    const c = normalize({
      rules: [
        {
          id: "preset-60",
          seconds: 60,
          lead: 0,
          enabled: true,
          builtin: true,
          tone: "siren",
          color,
        },
      ],
    });
    assert.equal(c.rules[0].builtin, true);
    assert.equal(c.rules[0].tone, "siren");
    assert.equal(c.rules[0].color, color);
  }
});
