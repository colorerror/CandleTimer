const $ = (id) => document.getElementById(id);
let state,
  config,
  queue = Promise.resolve(),
  revision = 0,
  logToday = true,
  audio;
const label = (r) =>
  r.seconds % 3600 === 0
    ? `${r.seconds / 3600} 小时`
    : r.seconds % 60 === 0
      ? `${r.seconds / 60} 分钟`
      : `${r.seconds} 秒`;
const tones = BellSounds.tones;
const colors = {
  none: "不闪烁",
  blue: "蓝色闪烁",
  white: "白色闪烁",
  green: "绿色闪烁",
  red: "红色闪烁",
  amber: "橙色闪烁",
  violet: "紫色闪烁",
  cyan: "青色闪烁",
  pink: "粉色闪烁",
};
function save() {
  const current = ++revision,
    snapshot = structuredClone(config);
  $("saved").textContent = "正在保存…";
  queue = queue
    .then(() => window.bell.save(snapshot))
    .then((s) => {
      state = s;
      if (current === revision) $("saved").textContent = "✓ 已保存";
      tick();
    })
    .catch((e) => {
      $("saved").textContent = e.message;
    });
}
function select(options, value, change, title) {
  const el = document.createElement("select");
  el.setAttribute("aria-label", title);
  for (const [v, text] of Object.entries(options)) {
    const o = new Option(text, v);
    el.add(o);
  }
  el.value = value;
  el.onchange = () => change(el.value);
  return el;
}
function renderCards() {
  $("rules").replaceChildren();
  for (const r of config.rules) {
    const card = document.createElement("article");
    card.className = "card" + (r.enabled ? " enabled" : "");
    card.dataset.id = r.id;
    const head = document.createElement("div");
    head.className = "card-head";
    const title = document.createElement("strong");
    title.textContent = label(r);
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "toggle";
    toggle.checked = r.enabled;
    toggle.setAttribute("aria-label", `启用 ${label(r)}`);
    toggle.onchange = () => {
      r.enabled = toggle.checked;
      card.classList.toggle("enabled", r.enabled);
      save();
    };
    head.append(title, toggle);
    const times = document.createElement("div");
    times.className = "card-times";
    times.innerHTML = "<span>关闭</span><span>--:--</span>";
    const sound = document.createElement("div");
    sound.className = "sound-row";
    sound.append(
      select(
        tones,
        r.tone,
        (v) => {
          r.tone = v;
          save();
        },
        `${label(r)} 声音`,
      ),
    );
    const preview = document.createElement("button");
    preview.textContent = "▷";
    preview.title = "试听声音";
    preview.onclick = () => play({ tone: r.tone, volume: config.volume });
    sound.append(preview);
    let leads = [0, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, r.lead];
    leads = [...new Set(leads)]
      .filter((v) => v < r.seconds)
      .sort((a, b) => a - b);
    const lead = select(
      Object.fromEntries(
        leads.map((v) => [v, v ? `◷ 提前 ${v} 秒` : "◷ 收线时提醒"]),
      ),
      r.lead,
      (v) => {
        r.lead = Number(v);
        save();
      },
      `${label(r)} 提前时间`,
    );
    const color = colorPicker(r);
    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = "×";
    remove.title = "移除此自定义计时器";
    remove.setAttribute("aria-label", "移除 " + label(r));
    remove.onclick = () => {
      config.rules = config.rules.filter((x) => x.id !== r.id);
      renderCards();
      save();
    };
    card.append(head, times, sound, lead, color);
    if (!r.builtin) card.append(remove);
    $("rules").append(card);
  }
  const add = document.createElement("button");
  add.className = "card add-card";
  add.innerHTML = "<span>＋</span>添加提醒<small>自定义收线周期</small>";
  add.onclick = () => {
    $("form-error").textContent = "";
    $("add-dialog").showModal();
  };
  $("rules").append(add);
  tick();
}
function renderDays() {
  $("days").replaceChildren();
  ["日", "一", "二", "三", "四", "五", "六"].forEach((name, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.className = config.session.days.includes(i) ? "active" : "";
    b.setAttribute("aria-pressed", config.session.days.includes(i));
    b.onclick = () => {
      config.session.days = config.session.days.includes(i)
        ? config.session.days.filter((d) => d !== i)
        : [...config.session.days, i];
      renderDays();
      save();
    };
    $("days").append(b);
  });
}
function sessionFields() {
  for (const key of [
    "preset",
    "timezone",
    "opens",
    "closes",
    "breakStart",
    "breakEnd",
  ])
    $(key).value = config.session[key];
  for (const key of ["allDay", "breakEnabled"])
    $(key).checked = config.session[key];
  $("zone-label").textContent = config.session.timezone;
  for (const key of ["opens", "closes"])
    $(key).disabled = config.session.allDay;
  renderDays();
}
function renderLogs() {
  const list = state.history.filter(
    (h) => !h.text.includes("调度偏差") && !h.text.includes("回调"),
  );
  $("logs").replaceChildren();
  for (const h of list.filter(
    (h) =>
      !logToday || new Date(h.at).toDateString() === new Date().toDateString(),
  )) {
    const row = document.createElement("div");
    row.className = "log-row";
    const t = document.createElement("time");
    t.textContent = h.time;
    const text = document.createElement("span");
    text.textContent = h.text;
    row.append(t, text);
    $("logs").append(row);
  }
  if (!$("logs").children.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "还没有提醒记录";
    $("logs").append(empty);
  }
  $("diagnostics").textContent = state.history
    .filter((h) => h.text.includes("调度偏差") || h.text.includes("回调"))
    .map((h) => h.time + " " + h.text)
    .join("\n");
}
const format = (t) =>
  new Date(t).toLocaleTimeString("zh-CN", { hour12: false });
const countdown = (t) => {
  const s = Math.max(0, Math.ceil((t - Date.now()) / 1000));
  return Number.isFinite(s)
    ? `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
    : "--:--";
};
function tick() {
  if (!state || !config) return;
  applyTheme();
  $("clock").textContent = format(Date.now());
  const next = state.next
    .filter((j) => j.due != null && j.due > Date.now() - 1000)
    .sort((a, b) => a.due - b.due)[0];
  $("status").textContent = config.paused
    ? "● 已暂停"
    : config.session.allDay
      ? "● 运行中 24×7"
      : "● 按交易时段运行";
  $("pause").textContent = config.paused ? "⏻ 启用提醒" : "⏻ 停止提醒";
  $("pause").classList.toggle("paused", config.paused);
  $("status").classList.toggle("paused", config.paused);
  $("timer").textContent = next ? countdown(next.due) : "--:--";
  $("next-title").textContent = next
    ? "下一次：" + label(next) + "收线提醒"
    : "启用一个周期以开始";
  $("next-time").textContent = next ? "提醒时间 " + format(next.due) : "—";
  for (const card of document.querySelectorAll(".card[data-id]")) {
    const job = state.next.find((j) => j.id === card.dataset.id);
    const texts = card.querySelectorAll(".card-times span");
    texts[0].textContent =
      job && job.due ? format(job.due).slice(0, 5) : "关闭";
    texts[1].textContent = job ? countdown(job.due) : "--:--";
  }
}
function play(e) {
  if (e.tone !== "silent" && e.volume > 0) {
    audio ||= new AudioContext();
    audio.resume();
    const sequence = BellSounds.notes(e.tone);
    const maxOverlap = Math.max(
      1,
      ...sequence.map((note) =>
        sequence
          .filter(
            (other) => other.at <= note.at && other.at + other.d > note.at,
          )
          .reduce((sum, other) => sum + (other.gain || 1), 0),
      ),
    );
    for (const n of sequence) {
      const o = audio.createOscillator(),
        g = audio.createGain(),
        t = audio.currentTime + n.at;
      o.frequency.setValueAtTime(n.f, t);
      if (n.end) o.frequency.exponentialRampToValueAtTime(n.end, t + n.d);
      o.type = n.type || "sine";
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, ((e.volume / 100) * 0.9 * (n.gain || 1)) / maxOverlap),
        t + 0.005,
      );
      g.gain.setValueAtTime(
        Math.max(0.0002, ((e.volume / 100) * 0.9 * (n.gain || 1)) / maxOverlap),
        t + n.d * 0.7,
      );
      g.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + n.d + 0.02);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
    }
  }
  if (e.flash && e.color !== "none") {
    document.body.style.setProperty(
      "--flash-color",
      {
        blue: "#4285f4",
        white: "#ffffff",
        green: "#22c55e",
        red: "#ef4444",
        amber: "#f59e0b",
        violet: "#a855f7",
        cyan: "#06b6d4",
        pink: "#ec4899",
      }[e.color],
    );
    document.body.classList.add("flash");
    setTimeout(() => document.body.classList.remove("flash"), 800);
  }
}
async function init() {
  state = await window.bell.state();
  config = structuredClone(state.config);
  applyTheme();
  themeFields();
  const zones = Intl.supportedValuesOf("timeZone");
  if (!zones.includes(config.session.timezone))
    zones.push(config.session.timezone);
  for (const z of zones) $("timezone").add(new Option(z, z));
  for (const key of ["native", "visual", "sound", "flash"]) {
    $(key).checked = config[key];
    $(key).onchange = () => {
      config[key] = $(key).checked;
      save();
    };
  }
  $("volume").value = config.volume;
  $("volume-value").textContent = config.volume + "%";
  $("volume").oninput = () => {
    config.volume = Number($("volume").value);
    $("volume-value").textContent = config.volume + "%";
    save();
  };
  for (const key of [
    "timezone",
    "opens",
    "closes",
    "breakStart",
    "breakEnd",
    "allDay",
    "breakEnabled",
  ])
    $(key).onchange = () => {
      config.session[key] = ["allDay", "breakEnabled"].includes(key)
        ? $(key).checked
        : $(key).value;
      config.session.preset = "custom";
      sessionFields();
      save();
    };
  $("preset").onchange = () => {
    const p = $("preset").value;
    if (p === "cn")
      Object.assign(config.session, {
        timezone: "Asia/Shanghai",
        opens: "09:30",
        closes: "15:00",
        days: [1, 2, 3, 4, 5],
        allDay: false,
        breakEnabled: true,
        breakStart: "11:30",
        breakEnd: "13:00",
      });
    if (p === "us")
      Object.assign(config.session, {
        timezone: "America/New_York",
        opens: "09:30",
        closes: "16:00",
        days: [1, 2, 3, 4, 5],
        allDay: false,
        breakEnabled: false,
      });
    if (p === "all") config.session.allDay = true;
    config.session.preset = p;
    sessionFields();
    save();
  };
  sessionFields();
  renderCards();
  renderLogs();
}
$("pause").onclick = () => {
  config.paused = !config.paused;
  save();
  tick();
};
$("test").onclick = () => window.bell.test();
$("theme").onclick = () => {
  const open = $("theme-panel").hidden;
  $("theme-panel").hidden = !open;
  $("theme").setAttribute("aria-expanded", String(open));
};
$("clear-rules").onclick = () => {
  config.rules.forEach((r) => (r.enabled = false));
  renderCards();
  save();
};
$("clear-log").onclick = () => window.bell.clearLog();
$("today").onclick = () => {
  logToday = true;
  $("today").classList.add("active");
  $("all-logs").classList.remove("active");
  renderLogs();
};
$("all-logs").onclick = () => {
  logToday = false;
  $("all-logs").classList.add("active");
  $("today").classList.remove("active");
  renderLogs();
};
$("cancel").onclick = () => $("add-dialog").close();
$("add-form").onsubmit = (e) => {
  e.preventDefault();
  const seconds = Number($("new-period").value) * Number($("new-unit").value);
  if (!Number.isInteger(seconds) || seconds < 10 || seconds > 86400) {
    $("form-error").textContent = "周期必须为 10 秒至 24 小时";
    return;
  }
  if (config.rules.length >= 30) {
    $("form-error").textContent = "最多 30 个提醒";
    return;
  }
  config.rules.push({
    id: crypto.randomUUID(),
    seconds,
    lead: 0,
    enabled: true,
    tone: "double",
    color: "blue",
  });
  renderCards();
  save();
  $("add-dialog").close();
};
window.bell.update((s) => {
  state = s;
  if (config) config.paused = s.config.paused;
  renderLogs();
  tick();
});
window.bell.alert(play);
init();
setInterval(tick, 250);

function colorPicker(r) {
  const box = document.createElement("details");
  box.className = "color-picker";
  const summary = document.createElement("summary");
  summary.setAttribute("aria-label", label(r) + " 闪烁颜色");
  const update = () => {
    summary.replaceChildren();
    const dot = document.createElement("i");
    dot.className = "flat-dot " + r.color;
    summary.append(dot, document.createTextNode(colors[r.color]));
  };
  update();
  const menu = document.createElement("div");
  menu.className = "color-menu";
  for (const [value, text] of Object.entries(colors)) {
    const button = document.createElement("button");
    button.type = "button";
    const dot = document.createElement("i");
    dot.className = "flat-dot " + value;
    button.append(dot, document.createTextNode(text));
    button.onclick = () => {
      r.color = value;
      update();
      box.open = false;
      save();
    };
    menu.append(button);
  }
  box.append(summary, menu);
  box.addEventListener("toggle", () => {
    if (box.open)
      document.querySelectorAll(".color-picker").forEach((other) => {
        if (other !== box) other.open = false;
      });
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      box.open = false;
      summary.focus();
    }
  });
  return box;
}
document.addEventListener("click", (e) =>
  document.querySelectorAll(".color-picker[open]").forEach((box) => {
    if (!box.contains(e.target)) box.open = false;
  }),
);

function applyTheme() {
  if (!config || !state) return;
  const dark = BellTheme.resolveDark(config, state.systemDark);
  if (document.body.classList.contains("dark") !== dark)
    document.body.classList.toggle("dark", dark);
  const icon = $("theme-icon");
  if (icon.dataset.dark === String(dark)) return;
  icon.dataset.dark = String(dark);
  icon.innerHTML = dark
    ? '<path d="M20.5 13.2A8.6 8.6 0 0 1 10.8 3.5a8.7 8.7 0 1 0 9.7 9.7Z"/>'
    : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
}
function themeFields() {
  document.querySelectorAll('input[name="theme-mode"]').forEach((input) => {
    input.checked = input.value === config.theme;
  });
  $("theme-schedule").hidden = config.theme !== "schedule";
  $("dark-start").value = config.darkStart;
  $("dark-end").value = config.darkEnd;
}
document.querySelectorAll('input[name="theme-mode"]').forEach(
  (input) =>
    (input.onchange = () => {
      config.theme = input.value;
      themeFields();
      applyTheme();
      save();
    }),
);
for (const [id, key] of [
  ["dark-start", "darkStart"],
  ["dark-end", "darkEnd"],
])
  $(id).onchange = () => {
    if (!$(id).value) return;
    const other = key === "darkStart" ? config.darkEnd : config.darkStart;
    if ($(id).value === other) {
      $("saved").textContent = "主题开始与结束时间不能相同";
      return;
    }
    config[key] = $(id).value;
    applyTheme();
    save();
  };
function closeTheme() {
  $("theme-panel").hidden = true;
  $("theme").setAttribute("aria-expanded", "false");
}
document.addEventListener("click", (e) => {
  if (!e.target.closest(".theme-control")) closeTheme();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("theme-panel").hidden) {
    closeTheme();
    $("theme").focus();
  }
});
