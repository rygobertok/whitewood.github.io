/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { tokens } from "../../tokens.js";
// Whether a lamp is lit now: its own state (a lamp show sets every lamp), else
// the state of the lamp it follows. Blinking lamps with a ladder chase: one
// step at a time from the far end toward the shot.
export const litNow = (lamp, state, time, ladders) => {
  const mode = state[lamp.id] ?? (lamp.follows ? state[lamp.follows] : undefined) ?? "off";
  if (mode === "on") return true;
  if (mode !== "blink") return false;
  const rungs = ladders.get(lamp.follows ?? lamp.id);
  if (rungs === undefined) return Math.floor(time * tokens.lamps.blinkRate * 2) % 2 === 0;
  const tick = Math.floor(time * tokens.lamps.chaseRate * (rungs + 1));
  return tick % (rungs + 1) === rungs - (lamp.step ?? 0);
};
// How many steps each followed lamp's ladder has.
export const laddersOf = lamps => lamps.reduce((map, l) => {
  if (l.follows !== undefined) map.set(l.follows, Math.max(map.get(l.follows) ?? 0, l.step ?? 0));
  return map;
}, new Map());
// Set only by the local test hook: holds the inserts in a chosen state so a
// browser check can look at them lit without the rules or the flashers.
export const lampOverride = {
  state: null
};