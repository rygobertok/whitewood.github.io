/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: targets the ball strikes: drop targets, which fall into the
// playfield when hit and rise again in banks, and standup targets, which stay.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial, yaw } from "../physics.js";
const facingYaw = facing => Math.atan2(-facing[1], facing[0]) + Math.PI / 2;
export const buildTargets = (world, body, table) => {
  const make = (kind, id, center, facing, bank) => {
    const spec = kind === "drop" ? config.devices.drop : config.devices.standup;
    const collider = world.createCollider(withMaterial(RAPIER.ColliderDesc.cuboid(spec.width / 2, spec.height / 2, spec.thickness / 2), "plastic").setTranslation(center[0], spec.height / 2, center[1]).setRotation(yaw(facingYaw(facing))).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
    return {
      handle: collider.handle,
      part: {
        kind,
        id,
        group: bank
      },
      center,
      facing,
      bank,
      down: false,
      collider
    };
  };
  return [...table.dropTargets.map(t => make("drop", t.id, t.center, t.facing, t.bank)), ...table.standups.map(t => make("standup", t.id, t.center, t.facing))];
};
export const dropTarget = target => {
  target.down = true;
  target.collider.setEnabled(false);
};
export const raiseBank = (targets, bank) => targets.filter(t => t.bank === bank).forEach(t => {
  t.down = false;
  t.collider.setEnabled(true);
});
export { facingYaw };