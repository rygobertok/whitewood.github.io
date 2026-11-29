/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
const n = (step, at, length, voice = "bell", gain = 1, glide) => ({
  step,
  at,
  length,
  gain,
  voice,
  glide
});
// An arpeggio up the major chord from `root`, one note every `gap` seconds.
const arpeggio = (root, count, gap, voice, gain = 1) => Array.from({
  length: count
}, (_, i) => {
  const chord = [0, 4, 7];
  const step = root + chord[i % 3] + 12 * Math.floor(i / 3);
  return n(step, i * gap, gap * 2.2, voice, gain);
});
const chord = (root, at, length, gain = 0.7) => [n(root, at, length, "synth", gain), n(root + 4, at, length, "synth", gain), n(root + 7, at, length, "synth", gain), n(root + 12, at, length, "bell", gain)];
const boom = (at, gain = 1) => n(-24, at, 0.55, "boom", gain);
const riser = (at, length, gain = 0.8) => n(0, at, length, "riser", gain);
const sparkle = (at, gain = 0.6) => n(24, at, 0.6, "sparkle", gain);
const theremin = (step, at, length, glide, gain = 0.8) => n(step, at, length, "theremin", gain, glide);
// Achievements, by callout.
export const calloutCue = {
  skillShot: [n(0, 0, 0.18, "synth", 0.8, 12), n(19, 0.16, 0.5), boom(0.16, 0.6), sparkle(0.2, 0.5)],
  combo: [n(12, 0, 0.12), n(19, 0.08, 0.3)],
  doorOpen: [n(-12, 0, 0.16, "synth"), n(0, 0.12, 0.3, "synth")],
  standupsComplete: [n(12, 0, 0.2), n(16, 0.08, 0.2), n(19, 0.16, 0.4)],
  lockLit: [n(7, 0, 0.15, "synth"), n(12, 0.12, 0.35), theremin(7, 0.1, 0.7, 5, 0.6)],
  // Loaded: the hoist climbs in steps, the round locks home with a thump,
  // and a bell says it is armed.
  ballLocked: [n(0, 0, 0.12, "synth", 0.7), n(5, 0.14, 0.12, "synth", 0.7), n(7, 0.28, 0.12, "synth", 0.7), n(12, 0.42, 0.18, "synth", 0.8), boom(0.62, 0.9), n(24, 0.66, 0.5), n(19, 0.78, 0.4, "bell", 0.6)],
  multiball: [...[0, 1, 2, 3].flatMap(i => [n(0, i * 0.22, 0.12, "synth", 0.8), n(7, i * 0.22 + 0.11, 0.12, "synth", 0.8)]), riser(0.2, 0.7, 0.9), theremin(-5, 0, 0.95, 17, 0.7), boom(0.9, 1), ...chord(12, 0.9, 1.1, 0.8), sparkle(0.95, 0.7)],
  jackpot: [riser(0, 0.3, 0.7), boom(0.3, 1), ...arpeggio(0, 6, 0.055, "bell").map(note => ({
    ...note,
    at: note.at + 0.3
  })), ...chord(12, 0.62, 0.9), sparkle(0.66, 0.7)],
  superLit: [n(12, 0, 0.12), n(19, 0.1, 0.12), n(24, 0.2, 0.4)],
  superJackpot: [...arpeggio(0, 9, 0.05, "bell"), ...chord(12, 0.46, 0.5), ...chord(17, 0.9, 0.5), ...chord(24, 1.34, 1.3, 0.85), riser(0, 0.46, 0.9), boom(0.46, 1), boom(1.34, 1), sparkle(1.36, 0.8)],
  modeLit: [n(7, 0, 0.12, "synth"), n(14, 0.1, 0.3)],
  modeStart: [n(0, 0, 0.12, "synth"), n(0, 0.14, 0.12, "synth"), n(7, 0.28, 0.12, "synth"), ...chord(12, 0.42, 0.7), boom(0.42, 0.8)],
  modeComplete: [...arpeggio(7, 5, 0.07, "bell"), ...chord(19, 0.36, 1), boom(0.36, 0.9), sparkle(0.4, 0.6)],
  modeOver: [n(7, 0, 0.25, "synth", 0.6), n(0, 0.2, 0.5, "synth", 0.6)],
  wizardLit: [...arpeggio(0, 6, 0.08, "synth", 0.8)],
  // The Invasion: an eerie theremin line, a tritone and a fall, over the
  // fanfare.
  wizard: [theremin(0, 0, 0.5, 0, 0.8), theremin(6, 0.45, 0.5, 0, 0.8), theremin(11, 0.9, 0.9, -11, 0.8), ...arpeggio(-12, 9, 0.07, "synth", 0.8), ...chord(12, 0.64, 0.6), ...chord(19, 1.24, 1.4, 0.9), riser(0.1, 0.54, 0.9), boom(0.64, 1), boom(1.24, 1), sparkle(1.26, 0.8)],
  extraBallLit: [n(12, 0, 0.15), n(24, 0.12, 0.4)],
  extraBall: [...chord(12, 0.05, 1.2, 0.8), n(24, 0.05, 1.2), boom(0.05, 0.9), sparkle(0.1, 0.7)],
  shootAgain: [n(12, 0, 0.2), n(19, 0.12, 0.5)],
  kickbackLit: [n(7, 0, 0.1, "synth", 0.6), n(14, 0.08, 0.25, "synth", 0.6)],
  deadEnd: [n(0, 0, 0.1), n(12, 0.06, 0.1), n(24, 0.12, 0.35)],
  bonusX: [n(12, 0, 0.1, "synth", 0.7, 7)],
  tiltWarning: [n(-24, 0, 0.25, "buzz", 0.8)],
  tilt: [n(-24, 0, 1.2, "buzz", 1, -5), boom(0, 1)],
  multiballOver: [n(7, 0, 0.3, "synth", 0.6), n(0, 0.25, 0.7, "synth", 0.6), theremin(12, 0, 1.2, -17, 0.6)]
};
// Hits. `streak` is how many quick hits came just before this one.
export const hitCue = (kind, streak) => {
  const climb = Math.min(12, streak * 2);
  switch (kind) {
    // An atomic bumper: its bell, a thump, and a burst of Geiger crackle.
    case "bumper":
      return [n(12 + climb, 0, 0.22, "bell", 0.7), n(-12, 0, 0.12, "boom", 0.35), n(0, 0, 0.35, "geiger", 0.55)];
    case "sling":
      return [n(19, 0, 0.09, "synth", 0.6, -12)];
    case "standup":
    case "door":
      return [n(16 + climb, 0, 0.3, "bell", 0.85), n(28 + climb, 0.04, 0.2, "bell", 0.35)];
    case "rollover":
      return [n(24, 0, 0.06, "synth", 0.35), n(28, 0.05, 0.12, "bell", 0.4)];
    case "spinner":
      return [n(31 + streak % 5, 0, 0.03, "bell", 0.22)];
    case "ramp":
      return [...arpeggio(4, 4, 0.06, "synth", 0.7), sparkle(0.2, 0.4)];
    case "saucer":
      return [n(0, 0, 0.18, "synth", 0.5, 7), n(12, 0.12, 0.35, "bell", 0.5)];
    // A ball lost: the theremin falls away.
    case "drain":
      return [theremin(7, 0, 0.9, -14, 0.55)];
    default:
      return null;
  }
};