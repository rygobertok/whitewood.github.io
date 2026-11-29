/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: builds Geometry3D for shapes the built-in primitives lack:
// a closed convex outline extruded between two heights, with smooth sides.
import { Geometry3D } from "@pixi/3d";
export const extrude = (outline, bottom, top) => {
  const n = outline.length;
  const cx = outline.reduce((s, p) => s + p[0], 0) / n;
  const cz = outline.reduce((s, p) => s + p[1], 0) / n;
  const area = outline.reduce((s, p, i) => {
    const q = outline[(i + 1) % n];
    return s + (p[0] * q[1] - q[0] * p[1]);
  }, 0);
  const ring = area < 0 ? outline : [...outline].reverse();
  const sideNormal = i => {
    const prev = ring[(i - 1 + n) % n];
    const next = ring[(i + 1) % n];
    const tx = next[0] - prev[0];
    const tz = next[1] - prev[1];
    const len = Math.hypot(tx, tz) || 1;
    return [-tz / len, tx / len];
  };
  const outward = i => {
    const [nx, nz] = sideNormal(i);
    const p = ring[i];
    return nx * (p[0] - cx) + nz * (p[1] - cz) >= 0 ? [nx, nz] : [-nx, -nz];
  };
  const sides = ring.flatMap((p, i) => {
    const [nx, nz] = outward(i);
    return [[p[0], bottom, p[1], nx, 0, nz], [p[0], top, p[1], nx, 0, nz]];
  });
  const cap = [[cx, top, cz, 0, 1, 0], ...ring.map(p => [p[0], top, p[1], 0, 1, 0])];
  const vertices = [...sides, ...cap];
  const sideIndices = ring.flatMap((_, i) => {
    const a = i * 2;
    const b = (i + 1) % n * 2;
    return [a, a + 1, b, b, a + 1, b + 1];
  });
  const base = sides.length;
  const capIndices = ring.flatMap((_, i) => [base, base + 1 + i, base + 1 + (i + 1) % n]);
  return new Geometry3D({
    positions: new Float32Array(vertices.flatMap(v => v.slice(0, 3))),
    normals: new Float32Array(vertices.flatMap(v => v.slice(3))),
    indices: new Uint16Array(orient(vertices, [...sideIndices, ...capIndices]))
  });
};
// A flat plate over a convex outline at height y, facing up, with its UVs
// spread over the outline's bounding box (u across x, v down z): a printed
// sheet laid on a part.
export const printedSheet = (outline, y,
// The box the print spans (x0, z0, x1, z1); the outline's own by default,
// so several pieces can share one print.
bounds) => {
  const xs = outline.map(p => p[0]);
  const zs = outline.map(p => p[1]);
  const [x0, z0, x1, z1] = bounds ?? [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  const n = outline.length;
  const cx = xs.reduce((s, x) => s + x, 0) / n;
  const cz = zs.reduce((s, z) => s + z, 0) / n;
  const points = [[cx, cz], ...outline];
  const vertices = points.map(([x, z]) => [x, y, z, 0, 1, 0]);
  const indices = outline.flatMap((_, i) => [0, 1 + i, 1 + (i + 1) % n]);
  return new Geometry3D({
    positions: new Float32Array(vertices.flatMap(v => v.slice(0, 3))),
    normals: new Float32Array(vertices.flatMap(v => v.slice(3))),
    uvs: new Float32Array(points.flatMap(([x, z]) => [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)])),
    indices: new Uint16Array(orient(vertices, indices))
  });
};
const orient = (vertices, indices) => Array.from({
  length: indices.length / 3
}, (_, t) => {
  const [i, j, k] = indices.slice(t * 3, t * 3 + 3);
  const [a, b, c] = [vertices[i], vertices[j], vertices[k]];
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const facing = nx * (a[3] + b[3] + c[3]) + ny * (a[4] + b[4] + c[4]) + nz * (a[5] + b[5] + c[5]);
  return facing >= 0 ? [i, j, k] : [i, k, j];
}).flat();