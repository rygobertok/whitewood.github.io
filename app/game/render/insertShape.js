/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { config } from "../../config.js";
export const insertSize = lamp => lamp.size * config.inserts.scale;
const circle = r => Array.from({
  length: 28
}, (_, i) => {
  const a = i / 28 * Math.PI * 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
// A pointed insert, like home plate: room for a word along its body.
const arrow = s => [[s, 0], [s * 0.25, s * 0.46], [-s, s * 0.46], [-s, -s * 0.46], [s * 0.25, -s * 0.46]];
// An arched window: a rectangle with a round top toward the back of the table,
// tall like the painted tower's windows.
const arch = s => {
  const h = s * 1.82;
  const top = Array.from({
    length: 15
  }, (_, i) => {
    const a = Math.PI + i / 14 * Math.PI;
    return [Math.cos(a) * s, -h * 0.4 + Math.sin(a) * s];
  });
  return [[-s, h], ...top, [s, h]];
};
export const insertOutline = lamp => {
  const s = insertSize(lamp);
  return lamp.shape === "circle" ? circle(s) : lamp.shape === "arrow" ? arrow(s) : arch(s);
};
// Rotation (radians, about the table's vertical) that turns the outline's +x
// toward the lamp's pointing direction.
export const insertAngle = lamp => lamp.pointing === undefined ? 0 : Math.atan2(lamp.pointing[1], lamp.pointing[0]);