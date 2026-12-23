(function (root) {
  const tones = {
    silent: "静音（仅视觉）",
    beep: "单声提示",
    double: "双声提示",
    triple: "三声提示",
    four: "四声提示",
    five: "五声提示",
    low: "低音提示",
    doubleLow: "双低音",
    doubleHigh: "双高音",
    long: "长音",
    twoLong: "双长音",
    horn: "低音长鸣",
    chime: "风铃",
    bell: "钟声",
    dingdong: "叮咚",
    marimba: "马林巴",
    rising: "上行琶音",
    falling: "下行琶音",
    sweepUp: "上行扫频",
    sweepDown: "下行扫频",
    trill: "颤音闹铃",
    siren: "警笛",
    laser: "激光",
    bird: "鸟鸣",
    tick: "轻滴答",
    doubleTick: "双滴答",
    wood: "木块",
    thud: "双闷击",
  };
  function notes(key) {
    const repeated = (n, f = 880, d = 0.14, gap = 0.23, type = "sine") =>
      Array.from({ length: n }, (_, i) => ({ at: i * gap, f, d, type }));
    switch (key) {
      case "silent":
        return [];
      case "double":
        return repeated(2);
      case "triple":
        return repeated(3);
      case "four":
        return repeated(4);
      case "five":
        return repeated(5);
      case "low":
        return repeated(1, 330);
      case "doubleLow":
        return repeated(2, 330);
      case "doubleHigh":
        return repeated(2, 1320);
      case "long":
        return repeated(1, 880, 0.65);
      case "twoLong":
        return repeated(2, 880, 0.65, 0.85);
      case "horn":
        return repeated(1, 180, 1, 1, "triangle");
      case "chime":
        return [1046, 1318, 1568].map((f, i) => ({
          at: i * 0.15,
          f,
          d: 0.8,
          type: "sine",
        }));
      case "bell":
        return [
          { at: 0, f: 660, d: 1.2, type: "sine" },
          { at: 0, f: 1323, d: 0.65, type: "sine", gain: 0.3 },
        ];
      case "dingdong":
        return [
          { at: 0, f: 784, d: 0.65 },
          { at: 0.38, f: 622, d: 0.8 },
        ];
      case "marimba":
        return [523, 659, 784].map((f, i) => ({
          at: i * 0.13,
          f,
          d: 0.22,
          type: "triangle",
        }));
      case "rising":
      case "falling":
        return (
          key === "rising" ? [440, 554, 659, 880] : [880, 659, 554, 440]
        ).map((f, i) => ({ at: i * 0.13, f, d: 0.22 }));
      case "sweepUp":
        return [{ at: 0, f: 220, end: 1760, d: 0.7 }];
      case "sweepDown":
        return [{ at: 0, f: 1760, end: 220, d: 0.7 }];
      case "trill":
        return repeated(10, 1100, 0.05, 0.08).map((n, i) => ({
          ...n,
          f: i % 2 ? 1400 : 1000,
        }));
      case "siren":
        return [
          { at: 0, f: 440, end: 1100, d: 0.5 },
          { at: 0.5, f: 1100, end: 440, d: 0.5 },
        ];
      case "laser":
        return [
          { at: 0, f: 2200, end: 100, d: 0.25, type: "sawtooth", gain: 0.4 },
        ];
      case "bird":
        return [
          { at: 0, f: 1400, end: 2800, d: 0.1 },
          { at: 0.15, f: 1800, end: 3200, d: 0.12 },
        ];
      case "tick":
        return repeated(1, 1500, 0.025);
      case "doubleTick":
        return repeated(2, 1500, 0.025, 0.12);
      case "wood":
        return [{ at: 0, f: 700, end: 280, d: 0.065, type: "triangle" }];
      case "thud":
        return [
          { at: 0, f: 160, end: 55, d: 0.13, type: "triangle" },
          { at: 0.2, f: 160, end: 55, d: 0.13, type: "triangle" },
        ];
      default:
        return repeated(1);
    }
  }
  const api = { tones, notes };
  if (typeof module !== "undefined") module.exports = api;
  else root.BellSounds = api;
})(globalThis);
