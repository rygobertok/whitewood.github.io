/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: saucers, the shallow holes that catch a slow ball, hold it,
// and kick it back out along their eject direction.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
export const buildSaucers = (world, body, table) => table.saucers.map(spec => {
  const {
    radius,
    captureSpeed,
    hold,
    eject,
    sink
  } = config.devices.saucer;
  const collider = world.createCollider(RAPIER.ColliderDesc.cylinder(0.01, radius).setTranslation(spec.center[0], 0.01, spec.center[1]).setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  const pin = ball => {
    ball.body.setTranslation({
      x: spec.center[0],
      y: config.ball.radius - sink,
      z: spec.center[1]
    }, true);
    ball.body.setLinvel({
      x: 0,
      y: 0,
      z: 0
    }, true);
    ball.body.setAngvel({
      x: 0,
      y: 0,
      z: 0
    }, true);
  };
  const saucer = {
    handle: collider.handle,
    part: {
      kind: "saucer",
      id: spec.id
    },
    center: spec.center,
    eject: spec.eject,
    held: undefined,
    timer: 0,
    keep: false,
    cooldown: 0,
    capture: ball => {
      const v = ball.body.linvel();
      if (saucer.held !== undefined || saucer.cooldown > 0 || Math.hypot(v.x, v.z) > captureSpeed) return false;
      saucer.held = ball;
      saucer.timer = hold;
      ball.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
      pin(ball);
      return true;
    },
    advance: dt => {
      saucer.cooldown = Math.max(0, saucer.cooldown - dt);
      if (saucer.held === undefined || saucer.keep) return;
      saucer.timer -= dt;
      if (saucer.timer <= 0) saucer.release();
    },
    release: () => {
      const ball = saucer.held;
      if (ball === undefined) return;
      saucer.held = undefined;
      saucer.keep = false;
      saucer.cooldown = 0.4;
      ball.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      ball.body.setTranslation({
        x: spec.center[0] + spec.eject[0] * (radius + 0.004),
        y: config.ball.radius,
        z: spec.center[1] + spec.eject[1] * (radius + 0.004)
      }, true);
      ball.body.setLinvel({
        x: spec.eject[0] * eject,
        y: 0,
        z: spec.eject[1] * eject
      }, true);
    }
  };
  return saucer;
});