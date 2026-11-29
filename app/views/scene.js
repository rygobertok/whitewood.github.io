/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
const SCALE = 0.5;
const GLIDE = 1.1; // seconds for colors to settle into a new mood
// The lamps' own warm white; the mood tints it this much.
const LAMP = [255, 228, 196];
const TINT = 0.4;
// The flash a burst of this size or more gives at full strength.
const FULL_BURST = 150;
const FLASH_FADE = 0.3; // seconds
const parse = hex => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
};
const css = ([r, g, b], alpha = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;
const toward = (from, to, k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
export const createScene = (canvas, reduced) => {
  const g = canvas.getContext("2d", {
    alpha: false
  });
  const state = {
    target: null,
    colors: {
      top: [9, 10, 13],
      bottom: [21, 23, 28],
      spill: LAMP,
      flash: [255, 217, 160]
    },
    flash: 0,
    alertUntil: -1,
    heat: 0,
    clock: 0,
    last: performance.now(),
    frame: 0,
    width: 0,
    height: 0
  };
  const fit = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * SCALE));
    const h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    if (w === state.width && h === state.height) return;
    canvas.width = w;
    canvas.height = h;
    state.width = w;
    state.height = h;
  };
  // A soft elliptical pool of light, falling off smoothly to nothing.
  const pool = (x, y, rx, ry, rgb, alpha) => {
    if (g === null || alpha <= 0) return;
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const ramp = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    ramp.addColorStop(0, css(rgb, alpha));
    ramp.addColorStop(0.35, css(rgb, alpha * 0.55));
    ramp.addColorStop(0.7, css(rgb, alpha * 0.15));
    ramp.addColorStop(1, css(rgb, 0));
    g.fillStyle = ramp;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const draw = dt => {
    if (g === null || state.target === null) return;
    const t = state.target;
    const k = 1 - Math.exp(-dt / (GLIDE / 3));
    const c = state.colors;
    c.top = toward(c.top, parse(t.top), k);
    c.bottom = toward(c.bottom, parse(t.bottom), k);
    c.spill = toward(c.spill, toward(LAMP, parse(t.warm), TINT), k);
    c.flash = toward(c.flash, parse(t.hot), k);
    const still = reduced();
    state.flash *= Math.exp(-dt / FLASH_FADE);
    // A lock: the flashers strobe, so the spill flickers.
    const strobe = !still && state.clock < state.alertUntil ? 0.35 * Math.max(0, Math.sin(state.clock * Math.PI * 2 * 5)) : 0;
    const flash = Math.min(1, state.flash + strobe);
    const {
      width: w,
      height: h
    } = state;
    // The wall.
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    const wall = g.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, css(c.top));
    wall.addColorStop(1, css(c.bottom));
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    // The machine's light: up the wall behind the head and the playfield,
    // and pooled on the floor under the cabinet.
    g.globalCompositeOperation = "lighter";
    const breath = still ? 1 : 1 + 0.04 * Math.sin(state.clock * Math.PI * 2 / t.pulse);
    const level = (0.75 + state.heat * 0.35) * breath;
    pool(w * 0.5, h * 0.18, w * 0.4, h * 0.55, c.spill, 0.085 * level);
    pool(w * 0.5, h * 1.02, w * 0.5, h * 0.2, c.spill, 0.13 * level);
    // A flash lights the room around the machine and fades.
    pool(w * 0.5, h * 0.4, w * 0.62, h * 0.75, c.flash, 0.16 * flash);
    pool(w * 0.5, h * 1.02, w * 0.6, h * 0.24, c.flash, 0.14 * flash);
  };
  const tick = now => {
    state.frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    if (document.hidden) return;
    state.clock += dt;
    fit();
    draw(dt);
  };
  state.frame = requestAnimationFrame(tick);
  return {
    mood: next => {
      if (state.target === null) {
        state.colors = {
          top: parse(next.top),
          bottom: parse(next.bottom),
          spill: toward(LAMP, parse(next.warm), TINT),
          flash: parse(next.hot)
        };
      }
      state.target = next;
    },
    heat: level => {
      state.heat = level;
    },
    alert: seconds => {
      state.alertUntil = state.clock + seconds;
    },
    burst: count => {
      const size = Math.min(1, count / FULL_BURST) * (reduced() ? 0.35 : 1);
      state.flash = Math.min(1, Math.max(state.flash, size));
    },
    destroy: () => cancelAnimationFrame(state.frame)
  };
};