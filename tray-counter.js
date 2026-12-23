function traySeconds(jobs, paused, now = Date.now()) {
  if (paused) return null;
  const due = Math.min(...jobs.map((j) => j.due).filter(Number.isFinite));
  if (!Number.isFinite(due)) return null;
  return Math.min(99, Math.max(0, Math.ceil((due - now) / 1000)));
}
module.exports = { traySeconds };
