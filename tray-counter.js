function remainingSeconds(jobs, paused, now = Date.now()) {
  if (paused) return null;
  const due = Math.min(...jobs.map((j) => j.due).filter(Number.isFinite));
  if (!Number.isFinite(due)) return null;
  return Math.max(0, Math.ceil((due - now) / 1000));
}
function traySeconds(jobs, paused, now = Date.now()) {
  const value = remainingSeconds(jobs, paused, now);
  return value === null ? null : Math.min(99, value);
}
function macTrayTitle(jobs, paused, now = Date.now()) {
  const value = remainingSeconds(jobs, paused, now);
  if (value === null) return "--:--";
  const minutes = Math.floor(value / 60);
  return (
    String(minutes).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0")
  );
}
module.exports = { traySeconds, macTrayTitle };
