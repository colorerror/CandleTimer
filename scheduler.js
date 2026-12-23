const formats = new Map();
function parts(now, zone) {
  if (!formats.has(zone))
    formats.set(
      zone,
      new Intl.DateTimeFormat("en-CA", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
    );
  const p = Object.fromEntries(
    formats
      .get(zone)
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    seconds: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second),
    day: new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`).getUTCDay(),
  };
}
const seconds = (t) =>
  Number(t.split(":")[0]) * 3600 + Number(t.split(":")[1]) * 60;
function allowed(now, session) {
  if (!session || session.allDay) return true;
  const p = parts(now, session.timezone);
  const start = seconds(session.opens),
    end = seconds(session.closes);
  const overnight = start > end;
  const day = overnight && p.seconds <= end ? (p.day + 6) % 7 : p.day;
  if (!session.days.includes(day)) return false;
  if (
    !(overnight
      ? p.seconds > start || p.seconds <= end
      : p.seconds > start && p.seconds <= end)
  )
    return false;
  return true;
}
function nextDue(now, period, lead, session) {
  let due;
  if (session) {
    const p = parts(now + lead * 1000, session.timezone);
    const left = period - (p.seconds % period);
    due =
      Math.floor((now + lead * 1000) / 1000) * 1000 + left * 1000 - lead * 1000;
  } else {
    due =
      (Math.floor((now + lead * 1000) / (period * 1000)) + 1) * period * 1000 -
      lead * 1000;
  }
  if (!session || session.allDay) return due;
  for (let i = 0; i < (8 * 86400) / period + 2; i++, due += period * 1000)
    if (allowed(due + lead * 1000, session)) return due;
  return Infinity;
}
class Scheduler {
  constructor(fire) {
    this.fire = fire;
    this.jobs = [];
  }
  configure(config, now = Date.now()) {
    this.session = config.session;
    this.jobs = config.paused
      ? []
      : config.rules
          .filter((r) => r.enabled)
          .map((r) => ({
            ...r,
            due: nextDue(now, r.seconds, r.lead, this.session),
          }));
  }
  tick(now = Date.now()) {
    for (const job of this.jobs)
      if (now >= job.due) {
        const due = job.due;
        job.due = nextDue(now, job.seconds, job.lead, this.session);
        if (now - due < 5000) this.fire(job, due);
      }
  }
}
function isQuietTime(now, session) {
  if (!session?.breakEnabled) return false;
  const p = parts(now, session.timezone),
    start = seconds(session.breakStart),
    end = seconds(session.breakEnd);
  return start > end
    ? p.seconds >= start || p.seconds < end
    : p.seconds >= start && p.seconds < end;
}
module.exports = { nextDue, Scheduler, allowed, isQuietTime };
