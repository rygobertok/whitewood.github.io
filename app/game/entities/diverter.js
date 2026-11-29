/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: a diverter on a ramp. While energized, a ball reaching its gate
// leaves the ramp down a wire chute and is set down in the saucer at its end.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { releaseBall } from "./carrier.js";
export const buildDiverters = (world, body, specs, carrier) => specs.map(spec => {
  const {
    sensorRadius,
    chuteSpeed,
    swingSeconds
  } = config.devices.diverter;
  const [x, z, y] = spec.at;
  const collider = world.createCollider(RAPIER.ColliderDesc.ball(sensorRadius).setTranslation(x, y + config.ball.radius, z).setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  const chute = spec.chute.map(([cx, cz, cy]) => [cx, cy, cz]);
  const diverter = {
    handle: collider.handle,
    part: {
      kind: "diverter",
      id: spec.id
    },
    spec,
    energized: false,
    swing: 0,
    respond: ball => {
      if (!diverter.energized || carrier.carrying(ball)) return false;
      carrier.start(ball, chute, chuteSpeed, arrived => releaseBall(arrived, chute[chute.length - 1], {
        x: 0,
        z: 0
      }));
      return true;
    },
    advance: dt => {
      const goal = diverter.energized ? 1 : 0;
      const step = dt / swingSeconds;
      diverter.swing = goal > diverter.swing ? Math.min(1, diverter.swing + step) : Math.max(0, diverter.swing - step);
    }
  };
  return diverter;
});