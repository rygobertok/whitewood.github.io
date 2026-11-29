/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: how the game adapts to the device and the player's settings:
// quality tier and the Auto governor, vibration, reduced motion, and the frame-time readout.
import { config } from "../config.js";
import { createGovernor, resolveRender, tierFor } from "./quality.js";
export const reduceMotion = settings => settings.reducedMotion === "on" || settings.reducedMotion === "system" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const applyMotion = settings => {
  document.documentElement.dataset.motion = reduceMotion(settings) ? "reduce" : "full";
};
const qualityKeys = ["quality", "resolution", "frameRate", "antialias", "shadows"];
export const createDevice = (stage, settings, onTier, onStats) => {
  const state = {
    tier: tierFor(settings()),
    lastBuzz: -Infinity,
    clock: 0,
    frames: 0,
    elapsed: 0
  };
  const governor = createGovernor(state.tier);
  const render = () => resolveRender(settings(), state.tier);
  applyMotion(settings());
  return {
    frame: ms => {
      state.clock += ms / 1000;
      state.frames += 1;
      state.elapsed += ms;
      if (settings().quality === "auto") {
        const next = governor.sample(ms, render().maxFps);
        if (next !== null) {
          state.tier = next;
          stage.applyRender(render());
          onTier(next);
        }
      }
      if (state.elapsed < 500) return;
      if (settings().frameReadout) onStats({
        fps: Math.round(state.frames * 1000 / state.elapsed),
        ms: Math.round(state.elapsed / state.frames * 10) / 10,
        tier: state.tier,
        auto: settings().quality === "auto"
      });
      state.frames = 0;
      state.elapsed = 0;
    },
    update: (next, previous) => {
      if (next.camera !== previous.camera) stage.setCamera(next.camera);
      if (next.reducedMotion !== previous.reducedMotion) applyMotion(next);
      if (qualityKeys.every(key => next[key] === previous[key])) return;
      if (next.quality !== previous.quality) {
        state.tier = tierFor(next);
        governor.reset(state.tier);
      }
      stage.applyRender(resolveRender(next, state.tier));
    },
    vibrate: kind => {
      if (!settings().haptics || typeof navigator.vibrate !== "function") return;
      if (!matchMedia("(pointer: coarse)").matches) return;
      if (kind !== "tilt" && state.clock - state.lastBuzz < config.haptics.gap) return;
      state.lastBuzz = state.clock;
      navigator.vibrate(config.haptics[kind]);
    }
  };
};