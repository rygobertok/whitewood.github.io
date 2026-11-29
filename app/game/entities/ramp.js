/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: ramps built from a centerline path with heights: the floor
// and side walls as triangle meshes shared by physics and rendering, and the made switch.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial } from "../physics.js";
// The plastic narrows over its last points into the wire's mouth.
const halfWidth = (ramp, i) => {
  const {
    funnel,
    mouth
  } = config.devices.wire;
  if (ramp.wireFrom === undefined) return ramp.width / 2;
  const t = Math.min(1, Math.max(0, (i - (ramp.wireFrom - funnel)) / funnel));
  return ramp.width / 2 + (mouth / 2 - ramp.width / 2) * t * t * (3 - 2 * t);
};
const edges = ramp => {
  const n = ramp.path.length;
  const pairs = ramp.path.map(([x, z, y], i) => {
    const [ax, az] = ramp.path[Math.max(0, i - 1)];
    const [bx, bz] = ramp.path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const nx = -(bz - az) / len;
    const nz = (bx - ax) / len;
    const h = halfWidth(ramp, i);
    return [[x + nx * h, y, z + nz * h], [x - nx * h, y, z - nz * h]];
  });
  return {
    left: pairs.map(p => p[0]),
    right: pairs.map(p => p[1])
  };
};
const upward = (p, a, b, c) => {
  const ux = p[b * 3] - p[a * 3];
  const uz = p[b * 3 + 2] - p[a * 3 + 2];
  const vx = p[c * 3] - p[a * 3];
  const vz = p[c * 3 + 2] - p[a * 3 + 2];
  return uz * vx - ux * vz >= 0 ? [a, b, c] : [a, c, b];
};
export const rampFloor = ramp => {
  const {
    left,
    right
  } = edges(ramp);
  const positions = left.flatMap((l, i) => [...l, ...right[i]]);
  const indices = left.slice(1).flatMap((_, i) => {
    const a = i * 2;
    return [...upward(positions, a, a + 1, a + 2), ...upward(positions, a + 1, a + 3, a + 2)];
  });
  return {
    positions,
    indices
  };
};
const crossings = ramp => {
  const {
    left,
    right
  } = edges(ramp);
  const {
    skirtBelow,
    capSlant
  } = config.devices.ramp;
  const n = ramp.path.length;
  const high = i => ramp.path[i][2] >= skirtBelow;
  return ramp.path.map((_, i) => i).filter(i => i > 0 && high(i) !== high(i - 1)).map(i => {
    const at = high(i) ? i : i - 1;
    const up = high(i) ? 1 : -1;
    const next = Math.min(n - 1, Math.max(0, at + up));
    const spacing = Math.hypot(ramp.path[next][0] - ramp.path[at][0], ramp.path[next][1] - ramp.path[at][1]) || 0.01;
    const room = up === 1 ? n - 1 - at : at;
    const reach = Math.min(room, Math.ceil(capSlant * ramp.width / spacing));
    const exit = Math.abs(left[at][0]) < Math.abs(right[at][0]) ? 0 : 1;
    return {
      at,
      up,
      exit,
      reach
    };
  });
};
const skirtedAt = (ramp, side) => {
  const skirt = config.devices.ramp.skirtBelow;
  const caps = crossings(ramp);
  return j => ramp.path[j][2] < skirt || caps.some(c => side !== c.exit && (j - c.at) * c.up >= 0 && (j - c.at) * c.up <= c.reach);
};
const wall = (ramp, line, low, only, height = () => ramp.wallHeight) => {
  const kept = line.slice(1).map((_, i) => i).filter(i => !only || low(i) && low(i + 1));
  const positions = kept.flatMap(i => [line[i], line[i + 1]].flatMap(([x, y, z], k) => [x, low(i + k) ? 0 : y, z, x, y + height(i + k), z]));
  const indices = kept.flatMap((_, k) => {
    const a = k * 4;
    return [a, a + 1, a + 2, a + 1, a + 3, a + 2];
  });
  return {
    positions,
    indices
  };
};
export const rampWalls = (ramp, heights) => {
  const {
    left,
    right
  } = edges(ramp);
  const tall = config.devices.wire.wallFor;
  return [left, right].map((line, side) => wall(ramp, line,
  // A wire has no skirts: it stands on brackets, open underneath.
  heights === undefined ? skirtedAt(ramp, side) : () => false, false, heights === undefined ? undefined : j => tall[(side === 0 ? heights.left : heights.right)[j]]));
};
// Only the skirted stretches of the side walls: what a wire ramp shows of its sides.
export const rampSkirts = ramp => {
  const {
    left,
    right
  } = edges(ramp);
  return [left, right].map((line, side) => wall(ramp, line, skirtedAt(ramp, side), true));
};
export const rampEnds = ramp => {
  const sides = Object.values(edges(ramp));
  return crossings(ramp).map(({
    at,
    up,
    exit,
    reach
  }) => {
    const [px, ay, pz] = sides[1 - exit][at + up * reach];
    const [bx, by, bz] = sides[exit][at - up];
    // The closed end reaches past the side wall, so a ball running down along
    // the wall's line cannot slip through the corner where the two meet.
    const len = Math.hypot(px - bx, pz - bz) || 1;
    const over = config.devices.ramp.capOverhang;
    const ax = px + (px - bx) / len * over;
    const az = pz + (pz - bz) / len * over;
    const lip = config.devices.ramp.floor;
    return {
      positions: [ax, 0, az, ax, ay - lip, az, bx, 0, bz, bx, Math.max(0, by - lip), bz],
      indices: [0, 1, 2, 1, 3, 2]
    };
  });
};
// ---------------------------------------------------------------------------
// Plastic climb and wire return
// ---------------------------------------------------------------------------
const slice = (ramp, from, to) => ({
  ...ramp,
  path: ramp.path.slice(from, to)
});
// The top edges of a ramp's side walls, where clear plastic catches light.
export const rampRims = ramp => {
  const {
    left,
    right
  } = edges(ramp);
  return [left, right].map(line => line.map(([x, y, z]) => [x, y + ramp.wallHeight, z]));
};
export const plasticOf = ramp => ramp.wireFrom === undefined ? ramp : slice(ramp, 0, ramp.wireFrom + 1);
export const wireOf = ramp => ramp.wireFrom === undefined ? null : {
  ...slice(ramp, ramp.wireFrom, ramp.path.length),
  wireFrom: undefined,
  width: config.devices.wire.mouth,
  wallHeight: config.devices.wire.cage
};
// One wire along the path, `offset` to the left (negative: right) and `lift` up.
export const railLine = (wire, offset, lift) => {
  const n = wire.path.length;
  return wire.path.map(([x, z, y], i) => {
    const [ax, az] = wire.path[Math.max(0, i - 1)];
    const [bx, bz] = wire.path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const nx = -(bz - az) / len;
    const nz = (bx - ax) / len;
    return [x + nx * offset, y + lift, z + nz * offset];
  });
};
export const wireLevels = wire => {
  const {
    gentle,
    tight,
    reach,
    span
  } = config.devices.wire.bends;
  const n = wire.path.length;
  // Curvature over a few points each way: neighbouring points alone read the
  // smoothed path's small wobbles as bends.
  const bend = wire.path.map((_, i) => {
    if (i - span < 0 || i + span > n - 1) return {
      left: 0,
      right: 0
    };
    const [ax, az] = wire.path[i - span];
    const [bx, bz] = wire.path[i];
    const [cx, cz] = wire.path[i + span];
    const d1 = [bx - ax, bz - az];
    const d2 = [cx - bx, cz - bz];
    const turn = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]);
    const run = (Math.hypot(...d1) + Math.hypot(...d2)) / 2 || 1;
    const radius = Math.abs(run / (turn || 1e-9));
    // Turning toward the left side throws the ball to the right, and back.
    const outer = turn > 0 ? "right" : "left";
    const level = radius < tight ? 2 : radius < gentle ? 1 : 0;
    const inner = radius < tight ? 1 : 0;
    return outer === "right" ? {
      left: inner,
      right: level
    } : {
      left: level,
      right: inner
    };
  });
  // Each wire starts a little before its bend and runs on a little after.
  const widen = side => bend.map((_, i) => Math.max(...bend.slice(Math.max(0, i - reach), Math.min(n, i + reach + 1)).map(b => b[side])));
  // The run-out down to the inlane: side wires both sides, as a wireform
  // keeps them where it drops the ball, or a fast ball rides up over the
  // bottom wires' low lip and leaves the wire in the air.
  const {
    runout
  } = config.devices.wire;
  const guard = levels => levels.map((level, i) => i >= n - runout ? Math.max(level, 1) : level);
  return {
    left: guard(widen("left")),
    right: guard(widen("right"))
  };
};
// The wires to draw: both bottom wires the whole way, and each side or top
// wire only over the stretches where the bends call for it.
export const wireRails = (wire, levels = wireLevels(wire)) => {
  const [bottom, side, top] = config.devices.wire.rails;
  // Index ranges [from, to] where `on` holds.
  const spans = on => on.reduce((acc, here, i) => {
    if (!here) return acc;
    const last = acc[acc.length - 1];
    if (last !== undefined && last[1] === i - 1) last[1] = i;else acc.push([i, i]);
    return acc;
  }, []);
  // A side or top wire bends down into the bottom wire on its side where it
  // starts and stops, as wireforms are welded.
  const sided = (sign, level) => {
    const base = railLine(wire, sign * bottom[0], bottom[1]);
    const extra = (offset, lift, min) => {
      const line = railLine(wire, sign * offset, lift);
      return spans(level.map(l => l >= min)).map(([from, to]) => [base[from], ...line.slice(from, to + 1), base[to]]);
    };
    return [...extra(side[0], side[1], 1), ...extra(top[0], top[1], 2)];
  };
  return [railLine(wire, bottom[0], bottom[1]), railLine(wire, -bottom[0], bottom[1]), ...sided(1, levels.left), ...sided(-1, levels.right)].filter(line => line.length >= 3);
};
// The hoops welded across a wireform: a U through every wire present at that
// point, closer together on bends than on straights, where they are only
// cross-ties under the two bottom wires.
export const wireHoops = (wire, levels = wireLevels(wire)) => {
  const [bottom, side, top] = config.devices.wire.rails;
  const {
    straightEvery,
    bendEvery,
    drop
  } = config.devices.wire.hoops;
  const lines = {
    bottom: [railLine(wire, bottom[0], bottom[1]), railLine(wire, -bottom[0], bottom[1])],
    side: [railLine(wire, side[0], side[1]), railLine(wire, -side[0], side[1])],
    top: [railLine(wire, top[0], top[1]), railLine(wire, -top[0], top[1])]
  };
  const n = wire.path.length;
  const picks = wire.path.map((_, i) => i).filter(i => i > 0 && i < n - 1).reduce((acc, i) => {
    const bend = levels.left[i] + levels.right[i] > 0;
    const gap = bend ? bendEvery : straightEvery;
    const last = acc[acc.length - 1];
    return last === undefined || i - last >= gap ? [...acc, i] : acc;
  }, []);
  return picks.map(i => {
    const up = (k, level) => [...(level >= 2 ? [lines.top[k][i]] : []), ...(level >= 1 ? [lines.side[k][i]] : [])];
    const under = k => {
      const [x, y, z] = lines.bottom[k][i];
      return [x, y - drop, z];
    };
    return [...up(0, levels.left[i]), under(0), under(1), ...up(1, levels.right[i]).reverse()];
  });
};
export const rampSwitchPoint = ramp => {
  const [x, z, y] = ramp.path[Math.round(ramp.switchAt * (ramp.path.length - 1))];
  return [x, y + config.ball.radius, z];
};
export const buildRamps = (world, body, ramps) => ramps.map(ramp => {
  const mesh = (s, material) => world.createCollider(withMaterial(RAPIER.ColliderDesc.trimesh(new Float32Array(s.positions), new Uint32Array(s.indices), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED), material), body);
  const plastic = plasticOf(ramp);
  mesh(rampFloor(plastic), "plastic");
  [...rampWalls(plastic), ...rampEnds(plastic)].forEach(wall => mesh(wall, "plastic"));
  // The wire's physics is the smooth channel its rails make: rails chatter at every joint.
  const wire = wireOf(ramp);
  if (wire !== null) {
    mesh(rampFloor(wire), "wire");
    rampWalls(wire, wireLevels(wire)).forEach(wall => mesh(wall, "wire"));
  }
  const [x, y, z] = rampSwitchPoint(ramp);
  const sensor = world.createCollider(RAPIER.ColliderDesc.ball(config.devices.ramp.switchRadius).setTranslation(x, y, z).setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  return {
    handle: sensor.handle,
    part: {
      kind: "ramp",
      id: ramp.id
    }
  };
});