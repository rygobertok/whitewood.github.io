/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: what the backdrop shows for the game's state: which palette
// (rest, a mode's own colors, multiball, the wizard mode, tilt, bonus) and how
// hot it runs, from a heat that scoring stokes and time cools.
import { tokens } from "../tokens.js";
const byMode = {
  Abduction: "smelt",
  "Shoot Them Down": "temper",
  "Low Orbit": "anneal",
  "Close Encounter": "cast",
  Invasion: "wizard"
};
export const moodOf = hud => {
  if (hud === null) return "rest";
  if (hud.tilted) return "tilt";
  if (hud.phase === "over") return "over";
  if (hud.phase === "bonus") return "bonus";
  const mode = hud.mode === null ? undefined : byMode[hud.mode.name];
  if (mode === "wizard") return "wizard";
  if (hud.multiball) return "multiball";
  return mode ?? "rest";
};
// Heat from 0 to 1: each score gain stokes it by its size on a log scale, and
// it cools steadily, so a run of hits builds and a quiet table settles.
export const heatAfter = (heat, gain, dt) => {
  const {
    stoke,
    cool
  } = tokens.backdrop.heat;
  const added = gain > 0 ? Math.log10(1 + gain) * stoke : 0;
  return Math.min(1, Math.max(0, heat + added - cool * dt));
};