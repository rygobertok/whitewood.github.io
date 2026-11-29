/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: playfield switches that never push the ball: rollovers in
// lanes, and spinners, whose flap keeps turning after the ball passes.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { yaw } from "../physics.js";
const sensor = desc => desc.setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
export const buildSwitches = (world, body, table) => {
  const {
    radius
  } = config.devices.rollover;
  const rollovers = table.rollovers.map(r => ({
    handle: world.createCollider(sensor(RAPIER.ColliderDesc.cylinder(0.01, radius)).setTranslation(r.center[0], 0.01, r.center[1]), body).handle,
    part: {
      kind: "rollover",
      id: r.id,
      group: r.group
    },
    respond: () => 1
  }));
  const {
    height,
    spinsPerSpeed
  } = config.devices.spinner;
  const spinners = table.spinners.map(s => {
    const spinner = {
      id: s.id,
      angle: 0,
      previousAngle: 0,
      rate: 0,
      facing: s.facing
    };
    const across = Math.atan2(s.facing[1], s.facing[0]);
    return {
      handle: world.createCollider(sensor(RAPIER.ColliderDesc.cuboid(s.width / 2, height / 2, 0.003)).setTranslation(s.center[0], height / 2, s.center[1]).setRotation(yaw(-across + Math.PI / 2)), body).handle,
      part: {
        kind: "spinner",
        id: s.id
      },
      spinner,
      respond: ball => {
        const v = ball.body.linvel();
        const through = v.x * s.facing[0] + v.z * s.facing[1];
        spinner.rate += through * spinsPerSpeed * Math.PI * 2;
        return Math.max(1, Math.round(Math.abs(through) * spinsPerSpeed));
      }
    };
  });
  return [...rollovers, ...spinners];
};
export const advanceSpinners = (switches, dt) => switches.forEach(({
  spinner
}) => {
  if (spinner === undefined) return;
  spinner.previousAngle = spinner.angle;
  spinner.angle += spinner.rate * dt;
  spinner.rate *= Math.exp(-config.devices.spinner.decay * dt);
  if (Math.abs(spinner.rate) < 0.5) spinner.rate = 0;
});