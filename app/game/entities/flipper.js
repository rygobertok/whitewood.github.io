/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: a flipper as a kinematic body the simulation rotates each
// step, so Rapier derives its velocity and it strikes the ball like a bat.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { circlePoints, convexHull } from "../../lib/geometry.js";
import { withMaterial, yaw } from "../physics.js";
const radians = degrees => degrees * Math.PI / 180;
export const flipperOutline = (direction, grow = 0) => {
  const {
    length,
    baseRadius,
    tipRadius
  } = config.flipper;
  return convexHull([...circlePoints(0, 0, baseRadius + grow, 24), ...circlePoints(direction * length, 0, tipRadius + grow, 24)]);
};
const outline = direction => new Float32Array([0, config.flipper.height].flatMap(y => flipperOutline(direction).flatMap(([x, z]) => [x, y, z])));
export const createFlipper = (world, spec) => {
  const direction = spec.side === "left" ? 1 : -1;
  const rest = radians(spec.restDegrees ?? config.flipper.restDegrees);
  const up = radians(spec.upDegrees ?? config.flipper.upDegrees);
  const bodyYaw = angle => -direction * angle;
  const travel = Math.abs(rest - up);
  const coil = 2 * travel / config.flipper.strokeTime ** 2;
  const spring = 2 * travel / config.flipper.returnTime ** 2;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(spec.pivot[0], 0, spec.pivot[1]).setRotation(yaw(bodyYaw(rest))));
  const desc = RAPIER.ColliderDesc.convexHull(outline(direction));
  if (desc === null) throw new Error(`flipper ${spec.id}: outline is not a convex shape`);
  const collider = world.createCollider(withMaterial(desc, "flipper").setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  const flipper = {
    spec,
    body,
    handle: collider.handle,
    held: false,
    angle: rest,
    previousAngle: rest,
    spin: 0,
    bodyYaw,
    moving: () => flipper.spin !== 0 || flipper.angle !== (flipper.held ? up : rest),
    advance: dt => {
      flipper.previousAngle = flipper.angle;
      const target = flipper.held ? up : rest;
      const toward = Math.sign(target - flipper.angle);
      const push = (flipper.held ? coil : spring) * dt;
      const spin = toward === 0 ? 0 : Math.sign(flipper.spin) === toward ? flipper.spin + toward * push : toward * push;
      const next = flipper.angle + spin * dt;
      const passed = toward !== 0 && Math.sign(target - next) !== toward;
      flipper.angle = passed ? target : next;
      flipper.spin = passed ? 0 : spin;
      body.setNextKinematicRotation(yaw(bodyYaw(flipper.angle)));
    }
  };
  return flipper;
};