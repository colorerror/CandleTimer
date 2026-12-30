const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  Notification,
  nativeImage,
  ipcMain,
  screen,
  powerMonitor,
  nativeTheme,
} = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { Scheduler } = require("./scheduler");
const { deliveryOptions } = require("./delivery");
const { normalize } = require("./config");
const { traySeconds, macTrayTitle } = require("./tray-counter");
let scheduler, trayValue;
const trayImages = new Map();
function updateTray() {
  if (process.platform === "darwin") {
    const title = macTrayTitle(scheduler.jobs, config.paused);
    if (title !== trayValue) {
      trayValue = title;
      tray.setTitle(title, { fontType: "monospacedDigit" });
      tray.setToolTip(
        config.paused
          ? "已暂停"
          : title === "--:--"
            ? "暂无提醒"
            : "距离提醒 " + title,
      );
    }
    return;
  }
  const value = traySeconds(scheduler.jobs, config.paused);
  if (value === trayValue) return;
  trayValue = value;
  const filename = value === null ? "icon.png" : `tray-${value}.png`;
  if (!trayImages.has(filename))
    trayImages.set(
      filename,
      nativeImage
        .createFromPath(path.join(__dirname, "assets", filename))
        .resize({ width: 32, height: 32 }),
    );
  tray.setImage(trayImages.get(filename));
  tray.setToolTip(
    value === null
      ? "Candle Bell · 已暂停"
      : `Candle Bell · ${value === 99 ? "距离提醒 ≥ 99 秒" : `距离提醒 ${value} 秒`}`,
  );
}
let win,
  tray,
  popup,
  quitting = false,
  config,
  file;
const notices = new Set(),
  history = [];
app.setAppUserModelId("org.candlebell.desktop");
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    win?.show();
  });
  const state = () => ({
    config,
    history,
    next: scheduler.jobs.map((j) => ({
      id: j.id,
      seconds: j.seconds,
      due: j.due,
    })),
    supported: Notification.isSupported(),
    systemDark: nativeTheme.shouldUseDarkColors,
  });
  const publish = () => win?.webContents.send("update", state());
  nativeTheme.on("updated", () => publish());
  const log = (text) => {
    history.unshift({
      at: Date.now(),
      time: new Date().toLocaleTimeString(),
      text,
    });
    history.splice(100);
    publish();
  };
  function visual(title, body) {
    if (popup && !popup.isDestroyed()) popup.close();
    const { x, y, width, height } = screen.getPrimaryDisplay().workArea;
    const notice = new BrowserWindow({
      width: 270,
      height: 88,
      x: x + width - 290,
      y: y + height - 108,
      show: false,
      frame: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      focusable: false,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, "popup-preload.js"),
      },
    });
    popup = notice;
    const escape = (value) =>
      String(value).replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
    const html = `<html><meta charset="UTF-8"><style>
      *{box-sizing:border-box}body{margin:0;padding:12px 12px;background:#fff;color:#17386b;font:13px system-ui;border:1px solid #93b8fb;border-left:4px solid #2563eb;height:100%;overflow:hidden}
      b{display:flex;align-items:center;gap:8px;color:#2563eb;padding-right:24px;font-size:13px;line-height:22px;white-space:nowrap}
      .icon{display:inline-grid;place-items:center;width:22px;height:22px;flex-shrink:0;border-radius:7px;background:#eaf2ff}
      p{margin:8px 0 0;color:#526784;font-size:12px;line-height:18px}
      button{position:absolute;right:7px;top:8px;width:26px;height:26px;display:grid;place-items:center;border:0;border-radius:6px;background:transparent;color:#7a8ba5;cursor:pointer;padding:5px}
      button:hover,button:focus-visible{background:#eaf2ff;color:#2563eb;outline:1px solid #93b8fb}
    </style><body><button id="dismiss" title="关闭提醒" aria-label="关闭提醒"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg></button><b><span class="icon">◷</span>${escape(title)}</b><p>${escape(body)}</p></body></html>`;
    notice.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
    let timer;
    notice.once("ready-to-show", () => {
      if (notice.isDestroyed()) return;
      notice.showInactive();
      timer = setTimeout(() => {
        if (!notice.isDestroyed()) notice.close();
      }, 8000);
    });
    notice.once("closed", () => {
      clearTimeout(timer);
      if (popup === notice) popup = null;
    });
  }
  function fire(job, due = Date.now()) {
    const sent = Date.now();
    const delivery = deliveryOptions(config, sent);
    log(`调度偏差 ${sent - due}ms · 本地提交`);
    const title = job.test ? "测试提醒" : `${job.seconds / 60} 分钟提醒`;
    const body = job.test
      ? "这是一条新的通知 · " + new Date().toLocaleTimeString()
      : job.lead
        ? `距离收线还有 ${job.lead} 秒`
        : "当前周期已到收线时间";
    log(title + " — " + body);
    if (delivery.native && Notification.isSupported()) {
      const n = new Notification({ title, body, silent: true });
      notices.add(n);
      n.on("click", () => win.show());
      n.on("failed", (_, error) => log("系统通知失败：" + error));
      n.on("show", () =>
        log(`系统 show 回调 +${Date.now() - sent}ms（非横幅可见确认）`),
      );
      n.on("close", () => notices.delete(n));
      n.show();
      setTimeout(() => notices.delete(n), 60000);
    }
    win.webContents.send("alert", {
      tone: job.tone || "double",
      color: job.color || "blue",
      volume: delivery.volume,
      flash: delivery.flash,
    });
    if (delivery.window) visual(title, body);
  }
  scheduler = new Scheduler(fire);
  function apply() {
    fs.writeFileSync(file, JSON.stringify(config, null, 2));
    scheduler.configure(config);
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: "打开 Candle Bell", click: () => win.show() },
        {
          label: config.paused ? "恢复提醒" : "暂停提醒",
          click: () => {
            config.paused = !config.paused;
            apply();
          },
        },
        { type: "separator" },
        { label: "退出", click: () => app.quit() },
      ]),
    );
    updateTray();
    publish();
  }
  app.whenReady().then(() => {
    file = path.join(app.getPath("userData"), "settings.json");
    config = {
      paused: false,
      native: true,
      visual: true,
      sound: true,
      rules: [
        { seconds: 300, lead: 10, enabled: true },
        { seconds: 900, lead: 0, enabled: false },
      ],
    };
    try {
      config = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {}
    config = normalize(config);
    for (const seconds of [60, 180, 300, 600, 900, 1800, 3600]) {
      let r =
        config.rules.find((r) => r.builtin && r.seconds === seconds) ||
        config.rules.find(
          (r) =>
            r.seconds === seconds &&
            (r.id === "preset-" + seconds || r.id.startsWith("rule-")),
        );
      if (!r) {
        r = {
          id: "preset-" + seconds,
          seconds,
          lead: 0,
          enabled: false,
          tone: "double",
          color: "none",
        };
        config.rules.push(r);
      }
      r.builtin = true;
    }
    config.presetsInitialized = true;
    config.rules.sort((a, b) => a.seconds - b.seconds);
    tray = new Tray(
      process.platform === "darwin"
        ? nativeImage.createEmpty()
        : nativeImage
            .createFromPath(path.join(__dirname, "assets/icon.png"))
            .resize({ width: 32, height: 32 }),
    );
    tray.on("click", () => win.show());
    win = new BrowserWindow({
      icon: path.join(__dirname, "assets/icon.png"),
      width: 1240,
      height: 920,
      minWidth: 720,
      minHeight: 600,
      backgroundColor: "#f4f6fa",
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
        autoplayPolicy: "no-user-gesture-required",
      },
    });
    win.loadFile("index.html");
    win.on("close", (e) => {
      if (!quitting) {
        e.preventDefault();
        win.hide();
      }
    });
    ipcMain.on("dismiss-popup", (event) => {
      if (popup && !popup.isDestroyed() && event.sender === popup.webContents)
        popup.close();
    });
    ipcMain.handle("state", state);
    ipcMain.handle("test", () => fire({ test: true }));
    ipcMain.handle("clear-log", () => {
      history.length = 0;
      publish();
    });
    ipcMain.handle("save", (_, c) => {
      const next = normalize(c);
      for (const r of config.rules.filter((r) => r.builtin)) {
        const match = next.rules.find((n) => n.id === r.id);
        if (!match || match.seconds !== r.seconds)
          throw Error("默认计时器不能移除或修改周期");
        match.builtin = true;
      }
      config = next;
      apply();
      return state();
    });
    apply();
    setInterval(() => {
      scheduler.tick();
      updateTray();
    }, 250);
    powerMonitor.on("resume", () => {
      scheduler.configure(config);
      log("睡眠恢复，已重新计算下一次提醒");
    });
  });
  app.on("before-quit", () => {
    quitting = true;
  });
  app.on("window-all-closed", () => {});
  app.on("activate", () => win?.show());
}
