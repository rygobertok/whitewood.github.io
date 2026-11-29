/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the Rapier world in the playfield's frame (x across, y out of
// the playfield, z down-table), gravity tilted by the pitch, and event draining.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../config.js";
export const tiltedGravity = pitchDegrees => {
  const pitch = pitchDegrees * Math.PI / 180;
  const g = config.physics.gravity;
  return new RAPIER.Vector3(0, -g * Math.cos(pitch), g * Math.sin(pitch));
};
export const yaw = angle => ({
  x: 0,
  y: Math.sin(angle / 2),
  z: 0,
  w: Math.cos(angle / 2)
});
export const withMaterial = (desc, material) => desc.setRestitution(config.materials[material].restitution).setFriction(config.materials[material].friction);
export const createPhysics = pitchDegrees => {
  const world = new RAPIER.World(tiltedGravity(pitchDegrees));
  world.timestep = config.physics.step;
  world.lengthUnit = config.physics.lengthUnit;
  const params = world.integrationParameters;
  params.numSolverIterations = config.physics.solverIterations;
  params.contact_natural_frequency = config.physics.contactFrequency;
  params.normalizedPredictionDistance = config.physics.predictionDistance;
  params.maxCcdSubsteps = config.physics.ccdSubsteps;
  const events = new RAPIER.EventQueue(true);
  return {
    world,
    step: onCollision => {
      world.step(events);
      events.drainCollisionEvents(onCollision);
    },
    destroy: () => {
      events.free();
      world.free();
    }
  };
};