/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: screen shake. Big events add trauma, small kicks only raise it,
// and it decays (offset grows with trauma squared); nudges move the table and spring it back.
import { tokens } from "../tokens.js";
const still = {
  x: 0,
  y: 0,
  z: 0
};
export const createShake = () => {
  const {
    maxOffset,
    frequency,
    decay,
    stackFrom,
    kinds,
    nudge
  } = tokens.shake;
  const state = {
    trauma: 0,
    time: 0,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0
  };
  const wave = seed => Math.sin(state.time * frequency * 2 * Math.PI + seed) * 0.6 + Math.sin(state.time * frequency * 3.7 + seed * 2.3) * 0.4;
  return {
    add: kind => {
      const amount = kinds[kind];
      state.trauma = Math.min(1, amount >= stackFrom ? state.trauma + amount : Math.max(state.trauma, amount));
    },
    nudge: (x, z) => {
      state.vx += x * nudge.distance * nudge.damping;
      state.vz += z * nudge.distance * nudge.damping;
    },
    sample: dt => {
      const step = Math.min(dt, 0.05);
      state.time += step;
      state.trauma = Math.max(0, state.trauma - decay * step);
      state.vx += (-nudge.stiffness * state.x - nudge.damping * state.vx) * step;
      state.vz += (-nudge.stiffness * state.z - nudge.damping * state.vz) * step;
      state.x += state.vx * step;
      state.z += state.vz * step;
      const amount = state.trauma * state.trauma;
      if (amount === 0 && Math.abs(state.x) + Math.abs(state.z) < 1e-6) return still;
      return {
        x: state.x + maxOffset * amount * wave(1.1),
        y: maxOffset * amount * wave(4.7),
        z: state.z + maxOffset * amount * wave(8.3)
      };
    },
    clear: () => {
      Object.assign(state, {
        trauma: 0,
        x: 0,
        z: 0,
        vx: 0,
        vz: 0
      });
    }
  };
};