(function (root) {
  function resolveDark(config, systemDark, now = new Date()) {
    if (config.theme === "system") return !!systemDark;
    if (config.theme === "dark") return true;
    if (config.theme !== "schedule") return false;
    const minutes = (t) => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + m;
    };
    const start = minutes(config.darkStart || "18:00"),
      end = minutes(config.darkEnd || "07:00"),
      current = now.getHours() * 60 + now.getMinutes();
    return start > end
      ? current >= start || current < end
      : current >= start && current < end;
  }
  const api = { resolveDark };
  if (typeof module !== "undefined") module.exports = api;
  else root.BellTheme = api;
})(globalThis);
