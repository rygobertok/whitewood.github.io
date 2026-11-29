/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the plunger: a kinematic tip in the shooter lane that the ball
// rests on, drawn back slowly by the player and released to strike the ball at a speed set by the pull.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial } from "../physics.js";
export const createPlunger = (world, table) => {
  const {
    travel,
    width,
    depth,
    height,
    drawSpeed
  } = config.plunger;
  const [x, z] = table.launch;
  const rest = z + config.ball.radius + depth / 2 + 0.0005;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, height / 2, rest));
  world.createCollider(withMaterial(RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2), "steel"), body);
  const state = {
    target: 0,
    firing: 0
  };
  const plunger = {
    body,
    pull: 0,
    previousPull: 0,
    aim: pull => {
      if (state.firing === 0) state.target = Math.min(1, Math.max(0, pull));
    },
    release: speed => {
      state.target = 0;
      state.firing = speed;
    },
    advance: dt => {
      plunger.previousPull = plunger.pull;
      const speed = state.firing > 0 ? state.firing : drawSpeed;
      const step = speed * dt / travel;
      const gap = state.target - plunger.pull;
      plunger.pull += Math.sign(gap) * Math.min(Math.abs(gap), step);
      if (state.firing > 0 && plunger.pull <= 0) state.firing = 0;
      body.setNextKinematicTranslation({
        x,
        y: height / 2,
        z: rest + plunger.pull * travel
      });
    }
  };
  return plunger;
};