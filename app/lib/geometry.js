/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
export const circlePoints = (cx, cz, radius, count) => Array.from({
  length: count
}, (_, i) => {
  const t = i / count * Math.PI * 2;
  return [cx + radius * Math.cos(t), cz + radius * Math.sin(t)];
});
const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const push = (hull, p) => hull.length >= 2 && turn(hull[hull.length - 2], hull[hull.length - 1], p) <= 0 ? push(hull.slice(0, -1), p) : [...hull, p];
const chain = points => points.reduce(push, []);
export const convexHull = points => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower = chain(sorted);
  const upper = chain([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
};