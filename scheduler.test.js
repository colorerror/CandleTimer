const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Scheduler, nextDue } = require("./scheduler");
test("lead time and exact boundary", () => {
  assert.equal(nextDue(0, 300, 10), 290000);
  assert.equal(nextDue(290000, 300, 10), 590000);
});
test("every cycle fires once, including subsequent cycles", () => {
  const events = [];
  const s = new Scheduler((j, t) => events.push(t));
  s.configure({ rules: [{ seconds: 10, lead: 0, enabled: true }] }, 0);
  for (const t of [10000, 10001, 20000, 20001, 30000]) s.tick(t);
  assert.deepEqual(events, [10000, 20000, 30000]);
});
test("sleep skips old events and pause clears jobs", () => {
  let count = 0;
  const s = new Scheduler(() => count++);
  s.configure({ rules: [{ seconds: 10, lead: 0, enabled: true }] }, 0);
  s.tick(65000);
  assert.equal(count, 0);
  s.tick(70000);
  assert.equal(count, 1);
  s.configure({ paused: true }, 70000);
  s.tick(80000);
  assert.equal(count, 1);
});
const { allowed } = require("./scheduler");
const session = {
  timezone: "America/New_York",
  opens: "09:30",
  closes: "16:00",
  days: [1, 2, 3, 4, 5],
  allDay: false,
  breakEnabled: false,
};
test("market timezone and daylight saving session gate", () => {
  assert.equal(allowed(Date.parse("2026-07-06T13:35:00Z"), session), true);
  assert.equal(allowed(Date.parse("2026-12-07T13:35:00Z"), session), false);
  assert.equal(allowed(Date.parse("2026-12-07T14:35:00Z"), session), true);
  assert.equal(allowed(Date.parse("2026-12-06T14:35:00Z"), session), false);
});
test("next reminder skips closed session and preserves lead", () => {
  assert.equal(
    nextDue(Date.parse("2026-12-07T14:20:00Z"), 300, 10, session),
    Date.parse("2026-12-07T14:34:50Z"),
  );
});
test("lunch break keeps scheduled reminders", () => {
  assert.equal(
    allowed(Date.parse("2026-12-07T17:00:00Z"), {
      ...session,
      breakEnabled: true,
      breakStart: "12:00",
      breakEnd: "13:00",
    }),
    true,
  );
});
