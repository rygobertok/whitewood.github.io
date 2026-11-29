/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// ---------------------------------------------------------------------------
// Math
// ---------------------------------------------------------------------------
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const lerp = (from, to, t) => from + (to - from) * t;
// ---------------------------------------------------------------------------
// Seeded randomness (mulberry32)
// ---------------------------------------------------------------------------
export const seededRandom = seed => {
  let state = seed >>> 0;
  return () => {
    state = state + 0x6d2b79f5 >>> 0;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------
const describe = value => `${JSON.stringify(value)} (${value === null ? "null" : typeof value})`;
const valueAt = (data, path) => path.reduce((node, key) => node !== null && typeof node === "object" ? node[key] : undefined, data);
export const parseOrThrow = (schema, data, source) => {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const record = issue.path.filter(key => typeof key === "number");
  const field = issue.path.filter(key => typeof key !== "number").join(".");
  const where = record.length > 0 ? ` [${record.join("][")}]` : "";
  throw new Error(`${source}${where} ${field || "(root)"}: ${issue.message}, got ${describe(valueAt(data, issue.path))}`);
};
// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
export const formatScore = score => new Intl.NumberFormat("en-US").format(score);