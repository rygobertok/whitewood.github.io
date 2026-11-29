/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: turns a triangle surface (positions and indices) into a
// Geometry3D with smooth vertex normals, for ramps and other generated parts.
import { Geometry3D } from "@pixi/3d";
// UVs are planar over the table (x across, z down), scaled so a texture
// repeats every `per` meters: brushed grain runs down the table.
export const surfaceGeometry = (surface, per = 0.05) => {
  const {
    positions,
    indices
  } = surface;
  const normals = new Float32Array(positions.length);
  Array.from({
    length: indices.length / 3
  }, (_, t) => indices.slice(t * 3, t * 3 + 3)).forEach(([a, b, c]) => {
    const ax = positions[a * 3];
    const ay = positions[a * 3 + 1];
    const az = positions[a * 3 + 2];
    const ux = positions[b * 3] - ax;
    const uy = positions[b * 3 + 1] - ay;
    const uz = positions[b * 3 + 2] - az;
    const vx = positions[c * 3] - ax;
    const vy = positions[c * 3 + 1] - ay;
    const vz = positions[c * 3 + 2] - az;
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    [a, b, c].forEach(i => n.forEach((value, k) => normals[i * 3 + k] += value));
  });
  Array.from({
    length: normals.length / 3
  }).forEach((_, i) => {
    const len = Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]) || 1;
    [0, 1, 2].forEach(k => normals[i * 3 + k] /= len);
  });
  const uvs = new Float32Array(positions.length / 3 * 2);
  for (let i = 0; i < positions.length / 3; i += 1) {
    uvs[i * 2] = positions[i * 3] / per;
    uvs[i * 2 + 1] = positions[i * 3 + 2] / per;
  }
  return new Geometry3D({
    positions: new Float32Array(positions),
    normals,
    uvs,
    indices: new Uint16Array(indices)
  });
};