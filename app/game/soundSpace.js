/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: where a sound sits for the player standing at the front of the
// cabinet: left-right pan from where it happens across the table, distance from
// how far up the table it is, how much of it reaches the room (reverb), and the
// same position as front-speaker gains (left, center, right) for surround output.
import { config } from "../config.js";
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const place = (at, table) => {
  const {
    spread,
    farGain,
    roomNear,
    roomFar,
    listener,
    scale
  } = config.audio.space;
  const pan = clamp(at.x / (table.width / 2), -1, 1) * spread;
  // 0 at the player's end of the table, 1 at the back.
  const depth = clamp((table.length / 2 - at.z) / table.length, 0, 1);
  const t = Math.abs(pan) * Math.PI / 2;
  const side = Math.sin(t);
  return {
    pan,
    gain: 1 - (1 - farGain) * depth,
    room: roomNear + (roomFar - roomNear) * depth,
    speakers: {
      left: pan < 0 ? side : 0,
      center: Math.cos(t),
      right: pan > 0 ? side : 0
    },
    position: {
      x: at.x * scale,
      y: (at.y - listener.height) * scale,
      z: (at.z - (table.length / 2 + listener.back)) * scale
    }
  };
};