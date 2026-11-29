/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: one-way gates. A ball moving the way a gate lets through
// ignores it; any other ball meets a solid wall. Collision groups switch per ball each step.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial, yaw } from "../physics.js";
const BALL = 0x0001;
const GATE = 0x0002;
const groups = (member, filter) => member << 16 | filter;
export const buildGates = (world, body, table) => table.gates.map(gate => {
  const {
    thickness,
    height
  } = config.devices.gate;
  const dx = gate.to[0] - gate.from[0];
  const dz = gate.to[1] - gate.from[1];
  const collider = world.createCollider(withMaterial(RAPIER.ColliderDesc.cuboid(Math.hypot(dx, dz) / 2, height / 2, thickness / 2), "steel").setTranslation((gate.from[0] + gate.to[0]) / 2, height / 2, (gate.from[1] + gate.to[1]) / 2).setRotation(yaw(Math.atan2(-dz, dx))).setCollisionGroups(groups(GATE, 0xffff)), body);
  return {
    ...gate,
    handle: collider.handle
  };
});
export const filterGates = (gates, balls, world) => {
  if (gates.length === 0) return;
  balls.forEach(ball => {
    const v = ball.body.linvel();
    const passing = gates.some(g => v.x * g.pass[0] + v.z * g.pass[1] > 0.05);
    world.getCollider(ball.handle).setCollisionGroups(groups(BALL, passing ? 0xffff & ~GATE : 0xffff));
  });
};