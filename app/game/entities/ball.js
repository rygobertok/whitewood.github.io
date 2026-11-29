/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the steel ball: a dynamic body with continuous collision
// detection, its real mass, and the previous pose kept for render interpolation.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial } from "../physics.js";
export const createBall = (world, x, z) => {
  const {
    radius,
    mass,
    linearDamping,
    angularDamping
  } = config.ball;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, radius, z).setCcdEnabled(true)
  // A ball on a slope never rests: sleeping would freeze one balanced on a corner.
  .setCanSleep(false).setLinearDamping(linearDamping).setAngularDamping(angularDamping));
  const collider = world.createCollider(withMaterial(RAPIER.ColliderDesc.ball(radius), "ball").setMass(mass).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  const ball = {
    body,
    handle: collider.handle,
    previous: {
      ...body.translation()
    },
    remember: () => {
      ball.previous = {
        ...body.translation()
      };
    },
    place: (px, pz) => {
      body.setTranslation({
        x: px,
        y: radius,
        z: pz
      }, true);
      body.setLinvel({
        x: 0,
        y: 0,
        z: 0
      }, true);
      body.setAngvel({
        x: 0,
        y: 0,
        z: 0
      }, true);
      ball.previous = {
        x: px,
        y: radius,
        z: pz
      };
    }
  };
  return ball;
};