/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the playfield's surface, drawn once into a canvas at load and
// laid under the clear coat: bare birch plywood (a rotary-cut face veneer, its
// grain running down the table, with the darker figure and pores of real
// wood), the colored plastic of every insert set into it, and soft contact
// shadows under the parts that never move. Real materials only; one texture,
// so it costs nothing per frame.
import { CanvasSource, Texture } from "pixi.js";
import { config } from "../../config.js";
import { tokens } from "../../tokens.js";
import { insertAngle, insertOutline, insertSize } from "./insertShape.js";
const PX = 2000; // canvas pixels per meter
const sheetTexture = canvas => new Texture({
  source: new CanvasSource({
    resource: canvas,
    autoGenerateMipmaps: true,
    scaleMode: "linear",
    maxAnisotropy: 4
  })
});
// Smooth value noise on a seeded lattice.
const noise2 = (() => {
  const size = 256;
  const table = new Float32Array(size * size);
  let n = 1234567;
  for (let i = 0; i < table.length; i += 1) {
    n = n * 1664525 + 1013904223 >>> 0;
    table[i] = n / 2 ** 32;
  }
  const at = (x, y) => table[(y % size + size) % size * size + (x % size + size) % size];
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
})();
// Birch veneer, written straight into pixels: fine fibers down the table,
// wandering slowly; broad soft figure; scattered dark pores.
const paintWood = (g, w, h) => {
  const wood = tokens.wood;
  const image = g.createImageData(w, h);
  const data = image.data;
  const [lr, lg, lb] = wood.light;
  const [dr, dg, db] = wood.dark;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      // The grain wanders sideways slowly as it runs down the table.
      const warp = noise2(x * 0.004, y * 0.0009) * 60;
      const u = x + warp;
      const fiber = noise2(u * 0.35, y * 0.004);
      const band = noise2(u * 0.03, y * 0.0015);
      const figure = noise2(u * 0.006, y * 0.0004);
      const pore = noise2(u * 1.3, y * 0.08) > 0.93 ? 0.35 : 0;
      const t = Math.min(1, Math.max(0, fiber * wood.fiber + band * wood.band + figure * wood.figure + pore));
      const i = (y * w + x) * 4;
      data[i] = lr + (dr - lr) * t;
      data[i + 1] = lg + (dg - lg) * t;
      data[i + 2] = lb + (db - lb) * t;
      data[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
};
export const drawPlayfield = async table => {
  const w = Math.round(table.width * PX);
  const h = Math.round(table.length * PX);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (g === null) return Texture.WHITE;
  paintWood(g, w, h);
  // Light falls off toward the cabinet walls and the corners, as the GI sits
  // inboard: a soft darkening baked into the wood.
  g.save();
  g.globalCompositeOperation = "multiply";
  const falloff = g.createRadialGradient(w / 2, h * 0.52, w * 0.25, w / 2, h * 0.52, h * 0.62);
  falloff.addColorStop(0, "#ffffff");
  falloff.addColorStop(1, tokens.wood.edge);
  g.fillStyle = falloff;
  g.fillRect(0, 0, w, h);
  const sides = g.createLinearGradient(0, 0, w, 0);
  sides.addColorStop(0, tokens.wood.side);
  sides.addColorStop(0.12, "#ffffff");
  sides.addColorStop(0.88, "#ffffff");
  sides.addColorStop(1, tokens.wood.side);
  g.fillStyle = sides;
  g.fillRect(0, 0, w, h);
  g.restore();
  // Wear: the finish dulls where the ball runs most, in soft dark arcs down
  // the inlanes to the flipper tips, across the flipper sweep, and in a ring
  // around each pop bumper.
  g.save();
  g.setTransform(PX, 0, 0, PX, w / 2, h / 2);
  g.globalCompositeOperation = "multiply";
  g.filter = `blur(${Math.round(tokens.wood.wear.width * PX * 0.35)}px)`;
  const wear = `rgba(90,60,30,${tokens.wood.wear.alpha * 4})`;
  g.strokeStyle = wear;
  g.lineCap = "round";
  g.lineWidth = tokens.wood.wear.width;
  table.flippers.filter(f => f.side === "left" || f.side === "right").filter(f => f.pivot[1] > 0.3).forEach(f => {
    const dir = f.side === "left" ? 1 : -1;
    // The flipper's sweep.
    g.beginPath();
    g.arc(f.pivot[0], f.pivot[1], config.flipper.length * 1.25, dir > 0 ? -0.6 : Math.PI - 0.5, dir > 0 ? 0.5 : Math.PI + 0.6);
    g.stroke();
    // Down the inlane to the flipper.
    g.beginPath();
    g.moveTo(f.pivot[0] - dir * 0.06, f.pivot[1] - 0.16);
    g.quadraticCurveTo(f.pivot[0] - dir * 0.05, f.pivot[1] - 0.04, f.pivot[0] + dir * 0.01, f.pivot[1] + 0.004);
    g.stroke();
  });
  table.bumpers.forEach(b => {
    g.beginPath();
    g.arc(b.center[0], b.center[1], config.devices.bumper.radius * 2.1, 0, Math.PI * 2);
    g.stroke();
  });
  g.restore();
  const at = (x, z) => [w / 2 + x * PX, h / 2 + z * PX];
  // Inserts: colored plastic set into the wood, deeper at the rim, ringed by
  // the dark line where the plastic meets the wood. Their printing and light
  // are in lamps.ts.
  table.lamps.forEach(lamp => {
    const tone = tokens.lamps.tones[lamp.tone];
    const shade = k => {
      const c = shift => Math.min(255, Math.round((tone >> shift & 255) * k));
      return `rgb(${c(16)},${c(8)},${c(0)})`;
    };
    const angle = insertAngle(lamp);
    const s = insertSize(lamp);
    const [px, py] = at(lamp.center[0], lamp.center[1]);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    g.setTransform(cos * PX, sin * PX, -sin * PX, cos * PX, px, py);
    g.beginPath();
    insertOutline(lamp).forEach(([x, z], i) => i === 0 ? g.moveTo(x, z) : g.lineTo(x, z));
    g.closePath();
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, s * 1.3);
    fill.addColorStop(0, shade(tokens.lamps.unlit.center));
    fill.addColorStop(0.65, shade(tokens.lamps.unlit.middle));
    fill.addColorStop(1, shade(tokens.lamps.unlit.rim));
    g.fillStyle = fill;
    g.fill();
    // Through the unlit plastic: the white reflector under it and the
    // bulb's glass in the middle, faint, so it reads as a lamp that is off.
    g.save();
    g.clip();
    const bx = lamp.shape === "arrow" ? -s * 0.2 : 0;
    const reflector = g.createRadialGradient(bx, 0, 0, bx, 0, s * 0.75);
    reflector.addColorStop(0, "rgba(255,248,235,0.34)");
    reflector.addColorStop(0.35, "rgba(255,248,235,0.14)");
    reflector.addColorStop(1, "rgba(255,248,235,0)");
    g.fillStyle = reflector;
    g.fillRect(-s * 2, -s * 2, s * 4, s * 4);
    g.restore();
    g.lineWidth = 0.0007;
    g.strokeStyle = "rgba(40,24,10,0.7)";
    g.stroke();
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Contact shadows: every part that never moves sits down into the
  // playfield with a soft dark shadow baked under it, cast a little away from
  // the key light. Shapes are drawn far off the canvas and only their blurred
  // shadows land, which every browser supports.
  const shade = tokens.contactShadow;
  const away = 4; // canvas widths: where the shapes themselves are drawn
  g.save();
  g.setTransform(PX, 0, 0, PX, w / 2 - away * w, h / 2);
  g.shadowOffsetX = away * w;
  g.shadowOffsetY = 0;
  const soft = (alpha, blur, draw) => {
    g.shadowColor = `rgba(0,0,0,${alpha})`;
    g.shadowBlur = blur * PX;
    g.fillStyle = "#000";
    g.strokeStyle = "#000";
    draw();
  };
  const disc = (x, z, r) => {
    g.beginPath();
    g.arc(x + shade.offset[0], z + shade.offset[1], r, 0, Math.PI * 2);
    g.fill();
  };
  table.walls.forEach(wall => soft(shade.wall, shade.wallBlur, () => {
    g.beginPath();
    wall.points.forEach(([x, z], i) => i === 0 ? g.moveTo(x + shade.offset[0], z + shade.offset[1]) : g.lineTo(x + shade.offset[0], z + shade.offset[1]));
    g.lineWidth = wall.thickness + shade.wallSpread;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.stroke();
  }));
  table.posts.forEach(post => soft(shade.post, shade.postBlur, () => disc(post.center[0], post.center[1], config.devices.post.radius * 1.3)));
  table.bumpers.forEach(b => soft(shade.bumper, shade.bumperBlur, () => disc(b.center[0], b.center[1], config.devices.bumper.radius * 1.25)));
  table.slingshots.forEach(sling => soft(shade.sling, shade.postBlur, () => {
    g.beginPath();
    sling.corners.forEach(([x, z], i) => i === 0 ? g.moveTo(x + shade.offset[0], z + shade.offset[1]) : g.lineTo(x + shade.offset[0], z + shade.offset[1]));
    g.closePath();
    g.lineWidth = config.devices.post.radius * 2;
    g.lineJoin = "round";
    g.fill();
    g.stroke();
  }));
  table.standups.forEach(t => soft(shade.post, shade.postBlur, () => disc(t.center[0], t.center[1], config.devices.standup.width * 0.6)));
  table.flippers.forEach(f => soft(shade.post, shade.postBlur, () => disc(f.pivot[0], f.pivot[1], config.flipper.baseRadius * 1.1)));
  g.restore();
  return sheetTexture(canvas);
};