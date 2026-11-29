/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: runtime shapes that do not come from the network: saved high
// scores and settings in localStorage (with the version 1 migration), and URL parameters.
import { z } from "zod";
// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export const tierSchema = z.enum(["low", "medium", "high", "ultra"]);
export const settingsSchema = z.object({
  ballsPerGame: z.union([z.literal(3), z.literal(5)]).catch(3),
  ballSave: z.enum(["off", "short", "normal", "long"]).catch("normal"),
  tilt: z.enum(["forgiving", "standard", "strict"]).catch("standard"),
  camera: z.enum(["player", "overhead", "low"]).catch("player"),
  touchLayout: z.enum(["standard", "left-handed"]).catch("standard"),
  haptics: z.boolean().catch(true),
  screenShake: z.boolean().catch(true),
  effectsVolume: z.number().int().min(0).max(100).catch(80),
  soundStage: z.enum(["speakers", "headphones", "surround"]).catch("speakers"),
  reducedMotion: z.enum(["system", "on", "off"]).catch("system"),
  bindings: z.record(z.string(), z.array(z.string()).max(3)).catch({}),
  quality: z.enum(["auto", "low", "medium", "high", "ultra"]).catch("auto"),
  resolution: z.enum(["tier", "50", "75", "100"]).catch("tier"),
  frameRate: z.enum(["display", "30", "60", "120"]).catch("display"),
  antialias: z.enum(["tier", "on", "off"]).catch("tier"),
  shadows: z.enum(["tier", "off", "low", "high"]).catch("tier"),
  gpu: z.enum(["high-performance", "low-power", "default"]).catch("high-performance"),
  frameReadout: z.boolean().catch(false),
  autoTier: tierSchema.nullable().catch(null)
});
export const defaultSettings = settingsSchema.parse({});
// ---------------------------------------------------------------------------
// High scores
// ---------------------------------------------------------------------------
export const entrySchema = z.object({
  initials: z.string().regex(/^[A-Z0-9 ?!-]{1,3}$/).catch("???"),
  score: z.number().int().nonnegative(),
  date: z.string().catch("")
});
export const savedSchema = z.object({
  version: z.literal(2),
  highScores: z.record(z.string(), z.array(entrySchema).max(10)).catch({}),
  hintsSeen: z.boolean().catch(false),
  lastInitials: z.string().regex(/^[A-Z0-9 ?!-]{1,3}$/).catch(""),
  settings: settingsSchema.catch(defaultSettings)
});
const legacySchema = z.object({
  version: z.literal(1),
  bestScores: z.record(z.string(), z.number().int().nonnegative()).catch({})
});
export const migrateLegacy = (raw, today) => {
  const legacy = legacySchema.safeParse(raw);
  if (!legacy.success) return null;
  return {
    version: 2,
    highScores: Object.fromEntries(Object.entries(legacy.data.bestScores).map(([table, score]) => [table, [{
      initials: "???",
      score,
      date: today
    }]])),
    hintsSeen: false,
    lastInitials: "",
    settings: defaultSettings
  };
};
// ---------------------------------------------------------------------------
// URL parameters
// ---------------------------------------------------------------------------
export const playSearchSchema = z.object({
  table: z.string().optional().catch(undefined),
  seed: z.coerce.number().int().optional().catch(undefined),
  panel: z.enum(["settings"]).optional().catch(undefined),
  advanced: z.coerce.boolean().optional().catch(undefined)
});
export const tableSearchSchema = z.object({
  table: z.string().optional().catch(undefined)
});
export const settingsSearchSchema = z.object({
  advanced: z.coerce.boolean().optional().catch(undefined)
});