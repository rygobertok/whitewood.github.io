/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the room the machine stands in, as an HDR environment for
// reflections and ambient light. Chrome only reads as chrome when it mirrors
// lights far brighter than white against dark surroundings, so this is a dark
// arcade at night drawn as a panorama: banks of tube lights overhead, neon
// strips and the glowing screens of other machines around the walls, the
// warm glow of this machine's own backbox behind it, and dark carpet below.
// Two canvases are drawn (the room's surfaces, and the light it emits), turned
// into linear light with the emitters boosted far past white, and converted
// to a cube once at load.
import { equirectToCube } from "@pixi/3d";
import { tokens } from "../../tokens.js";
const WIDTH = 1024;
const HEIGHT = 512;
const canvasOf = () => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  return {
    canvas,
    g: canvas.getContext("2d")
  };
};
const toLinear = c => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
export const createEnvironment = () => {
  const room = tokens.room;
  const surfaces = canvasOf();
  const lights = canvasOf();
  const s = surfaces.g;
  const l = lights.g;
  if (s === null || l === null) throw new Error("No 2D canvas");
  // Surfaces: ceiling, walls with the floor's warm spill, carpet.
  const ramp = s.createLinearGradient(0, 0, 0, HEIGHT);
  ramp.addColorStop(0, room.ceiling);
  ramp.addColorStop(0.42, room.wall);
  ramp.addColorStop(0.5, room.wall);
  ramp.addColorStop(0.56, room.spill);
  ramp.addColorStop(0.62, room.floor);
  ramp.addColorStop(1, room.floor);
  s.fillStyle = ramp;
  s.fillRect(0, 0, WIDTH, HEIGHT);
  l.fillStyle = "#000";
  l.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = (x, y, w, h, color, blur) => {
    l.save();
    l.shadowColor = color;
    l.shadowBlur = blur;
    l.fillStyle = color;
    l.fillRect(x, y, w, h);
    l.restore();
  };
  let seed = 17;
  const rnd = () => {
    seed = seed * 1664525 + 1013904223 >>> 0;
    return seed / 2 ** 32;
  };
  // Overhead: rows of long tube lights, foreshortened toward the horizon.
  [0.03, 0.09, 0.17, 0.27].forEach((y, row) => Array.from({
    length: 8
  }).forEach((_, i) => {
    const x = (i + row % 2 * 0.5) * (WIDTH / 8);
    const w = WIDTH / 8 - 34 + row * 4;
    glow(x + 17, y * HEIGHT, w, 7 - row, room.tube, 14);
  }));
  // Around the walls: other machines' screens and neon strips.
  Array.from({
    length: 14
  }).forEach((_, i) => {
    const x = i * WIDTH / 14;
    const w = WIDTH / 14;
    s.fillStyle = "#06060a";
    s.fillRect(x + 4, HEIGHT * 0.36, w - 8, HEIGHT * 0.16);
    const hue = room.screens[Math.floor(rnd() * room.screens.length)];
    glow(x + w * 0.18, HEIGHT * 0.38, w * 0.64, HEIGHT * 0.06, hue, 10);
  });
  glow(0, HEIGHT * 0.32, WIDTH, 3, room.neonCool, 16);
  glow(WIDTH * 0.5, HEIGHT * 0.32, WIDTH * 0.5, 3, room.neonWarm, 16);
  // Behind the machine: its own backbox, glowing warm.
  glow(WIDTH * 0.43, HEIGHT * 0.3, WIDTH * 0.14, HEIGHT * 0.14, room.backbox, 30);
  // A soft lit wall at eye level all around (the arcade's light washing its
  // walls), so upright chrome and steel read as silver, not black.
  const wash = l.createLinearGradient(0, HEIGHT * 0.38, 0, HEIGHT * 0.6);
  wash.addColorStop(0, "rgba(0,0,0,0)");
  wash.addColorStop(0.5, room.wash);
  wash.addColorStop(1, "rgba(0,0,0,0)");
  l.fillStyle = wash;
  l.fillRect(0, HEIGHT * 0.38, WIDTH, HEIGHT * 0.22);
  // Carpet flecks.
  Array.from({
    length: 2400
  }).forEach(() => {
    const x = rnd() * WIDTH;
    const y = HEIGHT * (0.62 + rnd() * 0.38);
    s.fillStyle = rnd() < 0.5 ? "#2a1a3a" : "#1a2236";
    s.fillRect(x, y, 2, 2);
  });
  // Linear light: the surfaces as they are, the emitters far past white.
  const base = s.getImageData(0, 0, WIDTH, HEIGHT).data;
  const emit = l.getImageData(0, 0, WIDTH, HEIGHT).data;
  const data = new Float32Array(WIDTH * HEIGHT * 3);
  for (let i = 0; i < WIDTH * HEIGHT; i += 1) {
    for (let k = 0; k < 3; k += 1) data[i * 3 + k] = toLinear(base[i * 4 + k]) + toLinear(emit[i * 4 + k]) * room.emission;
  }
  return equirectToCube({
    width: WIDTH,
    height: HEIGHT,
    data
  }, 256, "arcade-environment");
};