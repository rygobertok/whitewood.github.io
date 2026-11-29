/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { config } from "../config.js";
export const createLoop = (ticker, step, render) => {
  const state = {
    accumulator: 0,
    paused: false
  };
  const {
    step: dt,
    maxFrameTime
  } = config.physics;
  const advance = steps => {
    if (steps <= 0) return;
    step();
    advance(steps - 1);
  };
  const tick = t => {
    if (state.paused) return;
    state.accumulator += Math.min(t.deltaMS / 1000, maxFrameTime);
    const steps = Math.floor(state.accumulator / dt);
    state.accumulator -= steps * dt;
    advance(steps);
    render(state.accumulator / dt);
  };
  ticker.add(tick);
  return {
    pause: () => {
      state.paused = true;
    },
    resume: () => {
      state.paused = false;
      state.accumulator = 0;
    },
    destroy: () => {
      ticker.remove(tick);
    }
  };
};