/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: hinged doors that guard a shot. Closed, a door is a target the
// ball strikes; open, it swings up out of the way and the shot behind it is clear.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial, yaw } from "../physics.js";
import { facingYaw } from "./targets.js";
export const buildDoors = (world, body, doors) => doors.map(spec => {
  const {
    height,
    thickness,
    swingSeconds,
    guard
  } = config.devices.door;
  const r = config.ball.radius;
  const [fx, fz] = spec.facing;
  const collider = world.createCollider(withMaterial(RAPIER.ColliderDesc.cuboid(spec.width / 2, height / 2, thickness / 2), "steel").setTranslation(spec.center[0], height / 2, spec.center[1]).setRotation(yaw(facingYaw(spec.facing))).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  const door = {
    handle: collider.handle,
    part: {
      kind: "door",
      id: spec.id
    },
    spec,
    open: false,
    wanted: false,
    swing: 0,
    collider,
    setOpen: open => {
      door.wanted = open;
      if (!open) return;
      door.open = true;
      collider.setEnabled(false);
    },
    clear: balls => !balls.some(ball => {
      const p = ball.body.translation();
      if (p.y > r * 2) return false;
      const dx = p.x - spec.center[0];
      const dz = p.z - spec.center[1];
      const ahead = dx * fx + dz * fz;
      const across = Math.abs(dx * -fz + dz * fx);
      return ahead > -guard && ahead < r + thickness && across < spec.width / 2 + r;
    }),
    advance: (dt, balls) => {
      if (!door.wanted && door.open && door.clear(balls)) {
        door.open = false;
        collider.setEnabled(true);
      }
      const goal = door.open ? 1 : 0;
      const step = dt / swingSeconds;
      door.swing = goal > door.swing ? Math.min(goal, door.swing + step) : Math.max(goal, door.swing - step);
    }
  };
  return door;
});