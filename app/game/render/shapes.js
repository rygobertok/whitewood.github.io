/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: generated shapes the built-in primitives lack, built along +z:
// a lathe (a profile turned around the axis) and a helical tube for coil springs.
import { Geometry3D } from "@pixi/3d";
const build = (rows, closed) => {
  const width = rows[0].length;
  const positions = rows.flat().flatMap(v => v.slice(0, 3));
  const normals = rows.flat().flatMap(v => v.slice(3, 6));
  const indices = rows.slice(1).flatMap((_, r) => Array.from({
    length: closed ? width : width - 1
  }, (__, c) => {
    const a = r * width + c;
    const b = r * width + (c + 1) % width;
    const d = (r + 1) * width + c;
    const e = (r + 1) * width + (c + 1) % width;
    return [a, b, d, b, e, d];
  }).flat());
  return new Geometry3D({
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices)
  });
};
export const lathe = (profile, segments) => {
  const rows = profile.map(([r, z], i) => {
    const [pr, pz] = profile[Math.max(0, i - 1)];
    const [nr, nz] = profile[Math.min(profile.length - 1, i + 1)];
    const tr = nr - pr;
    const tz = nz - pz;
    const len = Math.hypot(tr, tz) || 1;
    const nRadial = tz / len;
    const nAxial = -tr / len;
    return Array.from({
      length: segments
    }, (_, s) => {
      const t = s / segments * Math.PI * 2;
      const c = Math.cos(t);
      const sn = Math.sin(t);
      return [r * c, r * sn, z, nRadial * c, nRadial * sn, nAxial];
    });
  });
  return build(rows, true);
};
export const coil = (turns, radius, wire, length) => {
  const steps = Math.round(turns * 18);
  const sides = 6;
  const rows = Array.from({
    length: steps + 1
  }, (_, i) => {
    const a = i / steps * turns * Math.PI * 2;
    const z = i / steps * length;
    const center = [radius * Math.cos(a), radius * Math.sin(a), z];
    const out = [Math.cos(a), Math.sin(a), 0];
    const along = [0, 0, 1];
    return Array.from({
      length: sides
    }, (_, s) => {
      const t = s / sides * Math.PI * 2;
      const n = [0, 1, 2].map(k => out[k] * Math.cos(t) + along[k] * Math.sin(t));
      return [...center.map((v, k) => v + n[k] * wire), ...n];
    });
  });
  return build(rows, true);
};
// A round tube along a polyline, with frames carried point to point so it never twists.
export const tube = (points, radius, sides) => {
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const norm = v => {
    const len = Math.hypot(...v) || 1;
    return v.map(x => x / len);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = points.length;
  const tangents = points.map((_, i) => norm(sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)])));
  const start = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const first = norm(cross(cross(tangents[0], start), tangents[0]));
  const normals = tangents.reduce((acc, t, i) => {
    const prev = i === 0 ? first : acc[i - 1];
    const along = prev.reduce((s, v, k) => s + v * t[k], 0);
    return [...acc, norm(prev.map((v, k) => v - along * t[k]))];
  }, []);
  const rows = points.map((p, i) => {
    const u = normals[i];
    const w = cross(tangents[i], u);
    return Array.from({
      length: sides
    }, (_, s) => {
      const a = s / sides * Math.PI * 2;
      const d = [0, 1, 2].map(k => u[k] * Math.cos(a) + w[k] * Math.sin(a));
      return [...p.map((v, k) => v + d[k] * radius), ...d];
    });
  });
  return build(rows, true);
};