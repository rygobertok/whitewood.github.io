/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the quality profile the stage renders with, resolved from the
// player's settings and tier, and the governor that steps Auto between tiers on measured frame times.
import { config } from "../config.js";
const tiers = config.quality.order;
export const startTier = () => matchMedia("(pointer: coarse)").matches ? config.quality.touchStart : config.quality.desktopStart;
export const tierFor = settings => settings.quality === "auto" ? settings.autoTier ?? startTier() : settings.quality;
export const resolveRender = (settings, tier) => {
  const spec = config.quality.tiers[tier];
  const dpr = Math.min(devicePixelRatio, config.quality.maxDpr);
  // Only a player's own choice in Settings lowers resolution.
  const scale = settings.resolution === "tier" ? 1 : Number(settings.resolution) / 100;
  return {
    resolution: Math.max(0.5, dpr * scale),
    antialias: settings.antialias === "tier" ? spec.antialias : settings.antialias === "on",
    shadows: settings.shadows === "tier" ? spec.shadows : settings.shadows,
    maxFps: settings.frameRate === "display" ? 0 : Number(settings.frameRate),
    bloom: spec.bloom,
    reflections: spec.reflections
  };
};
export const createGovernor = initial => {
  const {
    slowRatio,
    slowSeconds,
    smoothRatio,
    smoothSeconds,
    retryAfter,
    window
  } = config.quality;
  const state = {
    tier: initial,
    frames: [],
    slow: 0,
    smooth: 0,
    clock: 0,
    banned: new Map()
  };
  const interval = limitFps => {
    const sorted = [...state.frames].sort((a, b) => a - b);
    const display = Math.min(1000 / 60, sorted[Math.floor(sorted.length * 0.1)] ?? 1000 / 60);
    return limitFps > 0 ? Math.max(1000 / limitFps, display) : display;
  };
  const move = step => {
    const index = tiers.indexOf(state.tier) + step;
    const next = tiers[index];
    if (next === undefined || step > 0 && (state.banned.get(next) ?? -Infinity) > state.clock) return null;
    if (step < 0) state.banned.set(state.tier, state.clock + retryAfter);
    state.tier = next;
    state.slow = 0;
    state.smooth = 0;
    state.frames = [];
    return next;
  };
  return {
    sample: (ms, limitFps) => {
      if (ms <= 0 || ms > 250) return null;
      state.clock += ms / 1000;
      state.frames = [...state.frames.slice(-(window - 1)), ms];
      if (state.frames.length < 60) return null;
      const base = interval(limitFps);
      state.slow = ms > base * slowRatio ? state.slow + ms / 1000 : Math.max(0, state.slow - ms / 2000);
      state.smooth = ms <= base * smoothRatio ? state.smooth + ms / 1000 : 0;
      if (state.slow >= slowSeconds) return move(-1);
      if (state.smooth >= smoothSeconds) return move(1);
      return null;
    },
    reset: tier => {
      state.tier = tier;
      state.slow = 0;
      state.smooth = 0;
      state.frames = [];
    }
  };
};