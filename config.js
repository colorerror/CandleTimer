const { tones } = require("./sounds");
const defaults = {
  paused: false,
  native: true,
  visual: true,
  sound: true,
  flash: true,
  volume: 80,
  theme: "light",
  darkStart: "18:00",
  darkEnd: "07:00",
  session: {
    preset: "custom",
    timezone: "Asia/Shanghai",
    opens: "09:30",
    closes: "16:00",
    days: [1, 2, 3, 4, 5],
    allDay: true,
    breakEnabled: false,
    breakStart: "11:30",
    breakEnd: "13:00",
  },
  rules: [],
};
function normalize(c) {
  const result = {
    ...defaults,
    ...c,
    session: { ...defaults.session, ...c?.session },
  };
  if (!Array.isArray(result.rules) || result.rules.length > 30)
    throw Error("最多添加 30 个提醒");
  result.rules = result.rules.map((r, i) => {
    if (
      !Number.isInteger(r.seconds) ||
      r.seconds < 10 ||
      r.seconds > 86400 ||
      !Number.isInteger(r.lead) ||
      r.lead < 0 ||
      r.lead >= r.seconds
    )
      throw Error("周期为 10–86400 秒，提前量须小于周期");
    return {
      id: typeof r.id === "string" ? r.id : `rule-${i}`,
      seconds: r.seconds,
      lead: r.lead,
      enabled: !!r.enabled,
      builtin: !!r.builtin,
      tone: Object.hasOwn(tones, r.tone) ? r.tone : "double",
      color: [
        "none",
        "blue",
        "white",
        "green",
        "red",
        "amber",
        "violet",
        "cyan",
        "pink",
      ].includes(r.color)
        ? r.color
        : "blue",
    };
  });
  new Intl.DateTimeFormat("en", { timeZone: result.session.timezone });
  for (const k of ["opens", "closes", "breakStart", "breakEnd"])
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(result.session[k]))
      throw Error("时间无效");
  if (
    !Array.isArray(result.session.days) ||
    result.session.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)
  )
    throw Error("交易日无效");
  result.volume = Math.min(100, Math.max(0, Number(result.volume) || 0));
  if (!["light", "dark", "system", "schedule"].includes(result.theme))
    result.theme = "light";
  for (const key of ["darkStart", "darkEnd"])
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(result[key]))
      throw Error("主题切换时间无效");
  if (result.darkStart === result.darkEnd)
    throw Error("深色主题开始与结束时间不能相同");
  return result;
}
module.exports = { normalize };
