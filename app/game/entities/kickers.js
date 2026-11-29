/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the solenoid-driven parts that push the ball: pop bumpers
// (radially), slingshots (off their rubber face) and kickbacks (up the outlane).
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { circlePoints, convexHull } from "../../lib/geometry.js";
import { withMaterial, yaw } from "../physics.js";
const flat = v => Math.hypot(v.x, v.z) || 1;
const sensorEvents = desc => desc.setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
// ---------------------------------------------------------------------------
// Pop bumpers
// ---------------------------------------------------------------------------
const bumper = (world, body, id, center) => {
  const {
    radius,
    height,
    kick
  } = config.devices.bumper;
  const collider = world.createCollider(withMaterial(RAPIER.ColliderDesc.cylinder(height / 2, radius), "plastic").setTranslation(center[0], height / 2, center[1]).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  return {
    handle: collider.handle,
    part: {
      kind: "bumper",
      id
    },
    armed: true,
    firedAt: -1,
    respond: ball => {
      const p = ball.body.translation();
      const out = {
        x: p.x - center[0],
        z: p.z - center[1]
      };
      const n = flat(out);
      const v = ball.body.linvel();
      const along = (v.x * out.x + v.z * out.z) / n;
      const boost = Math.max(kick, along) - along;
      ball.body.setLinvel({
        x: v.x + out.x / n * boost,
        y: v.y,
        z: v.z + out.z / n * boost
      }, true);
      return true;
    }
  };
};
// ---------------------------------------------------------------------------
// Slingshots
// ---------------------------------------------------------------------------
export const slingFace = sling => {
  const [a, b, c] = sling.corners;
  const dx = c[0] - a[0];
  const dz = c[1] - a[1];
  const length = Math.hypot(dx, dz);
  const raw = {
    x: -dz / length,
    z: dx / length
  };
  const inward = (b[0] - a[0]) * raw.x + (b[1] - a[1]) * raw.z;
  const normal = inward > 0 ? {
    x: -raw.x,
    z: -raw.z
  } : raw;
  return {
    a,
    c,
    length,
    normal,
    angle: Math.atan2(-dz, dx)
  };
};
const slingshot = (world, body, sling) => {
  const {
    height,
    kick,
    threshold
  } = config.devices.sling;
  const post = config.devices.post.radius;
  const outline = convexHull(sling.corners.flatMap(([x, z]) => circlePoints(x, z, post, 12)));
  const hull = RAPIER.ColliderDesc.convexHull(new Float32Array([0, height].flatMap(y => outline.flatMap(([x, z]) => [x, y, z]))));
  if (hull === null) throw new Error(`slingshot ${sling.id}: corners do not form a shape`);
  world.createCollider(withMaterial(hull, "plastic"), body);
  const face = slingFace(sling);
  const skin = 0.002;
  const collider = world.createCollider(withMaterial(RAPIER.ColliderDesc.cuboid(face.length / 2, height / 2, skin), "rubber").setTranslation((face.a[0] + face.c[0]) / 2 + face.normal.x * (post + skin), height / 2, (face.a[1] + face.c[1]) / 2 + face.normal.z * (post + skin)).setRotation(yaw(face.angle)).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  return {
    handle: collider.handle,
    part: {
      kind: "sling",
      id: sling.id
    },
    armed: true,
    firedAt: -1,
    respond: ball => {
      const v = ball.body.linvel();
      const into = -(v.x * face.normal.x + v.z * face.normal.z);
      if (into < threshold) return false;
      const along = -into;
      const boost = Math.max(kick, along) - along;
      ball.body.setLinvel({
        x: v.x + face.normal.x * boost,
        y: v.y,
        z: v.z + face.normal.z * boost
      }, true);
      return true;
    }
  };
};
// ---------------------------------------------------------------------------
// Kickbacks
// ---------------------------------------------------------------------------
const kickback = (world, body, id, center, direction) => {
  const {
    radius,
    speed
  } = config.devices.kickback;
  const collider = world.createCollider(sensorEvents(RAPIER.ColliderDesc.cylinder(0.02, radius)).setTranslation(center[0], 0.02, center[1]), body);
  const kicker = {
    handle: collider.handle,
    part: {
      kind: "kickback",
      id
    },
    armed: true,
    firedAt: -1,
    respond: ball => {
      if (!kicker.armed) return false;
      ball.body.setLinvel({
        x: direction[0] * speed,
        y: 0,
        z: direction[1] * speed
      }, true);
      return true;
    }
  };
  return kicker;
};
export const buildKickers = (world, body, table) => [...table.bumpers.map(b => bumper(world, body, b.id, b.center)), ...table.slingshots.map(s => slingshot(world, body, s)), ...table.kickbacks.map(k => kickback(world, body, k.id, k.center, k.direction))];