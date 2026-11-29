/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
const shows = {
  modeStart: [{
    kind: "sweep",
    length: 0.55
  }],
  modeComplete: [{
    kind: "sweep",
    length: 0.5
  }, {
    kind: "flash",
    length: 0.6
  }],
  multiball: [{
    kind: "sweep",
    length: 0.45
  }, {
    kind: "sweep",
    length: 0.45
  }, {
    kind: "flash",
    length: 0.9
  }],
  wizard: [{
    kind: "sweep",
    length: 0.4
  }, {
    kind: "sweep",
    length: 0.4
  }, {
    kind: "sweep",
    length: 0.4
  }, {
    kind: "flash",
    length: 1.2
  }],
  jackpot: [{
    kind: "flash",
    length: 0.45
  }],
  superJackpot: [{
    kind: "flash",
    length: 1.2
  }],
  extraBall: [{
    kind: "flash",
    length: 0.8
  }],
  skillShot: [{
    kind: "sweep",
    length: 0.5
  }]
};
export const createLampShow = (lamps, tableLength) => {
  const queue = [];
  // 0 at the player's end of the table, 1 at the back.
  const depth = new Map(lamps.map(l => [l.id, 0.5 - l.center[1] / tableLength]));
  return {
    attract: (state, now) => {
      const period = 2.4;
      const t = now % period / period;
      const band = t < 0.5 ? t * 2 : 2 - t * 2;
      return Object.fromEntries(lamps.map(l => {
        const own = state[l.id] ?? "off";
        if (own !== "off") return [l.id, own];
        const d = Math.abs((depth.get(l.id) ?? 0) - (0.08 + band * 0.84));
        return [l.id, d < 0.13 ? "on" : "off"];
      }));
    },
    play: (key, now) => {
      const steps = shows[key];
      if (steps === undefined) return;
      const after = Math.max(now, ...queue.map(s => s.start + s.length));
      steps.reduce((at, step) => {
        queue.push({
          ...step,
          start: at
        });
        return at + step.length;
      }, after);
    },
    apply: (state, now) => {
      const live = queue.filter(s => now < s.start + s.length);
      queue.splice(0, queue.length, ...live);
      const show = live.find(s => now >= s.start);
      if (show === undefined) return state;
      const t = (now - show.start) / show.length;
      return Object.fromEntries(lamps.map(l => {
        if (show.kind === "flash") return [l.id, Math.floor(t * 8) % 2 === 0 ? "on" : "off"];
        const band = Math.abs((depth.get(l.id) ?? 0) - (t * 1.3 - 0.15));
        return [l.id, band < 0.14 ? "on" : "off"];
      }));
    }
  };
};