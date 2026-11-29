/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { config } from "../../config.js";
const onPlayfield = ball => ball.body.translation().y < config.ball.radius * 1.6;
export const createMagnets = specs => {
  const {
    pulseOn,
    pulseEvery
  } = config.devices.magnet;
  const clock = {
    time: 0
  };
  const near = (spec, ball) => {
    const p = ball.body.translation();
    const dx = spec.center[0] - p.x;
    const dz = spec.center[1] - p.z;
    return {
      dx,
      dz,
      d: Math.hypot(dx, dz)
    };
  };
  const pull = (spec, ball, dt) => {
    const {
      dx,
      dz,
      d
    } = near(spec, ball);
    if (d > spec.radius || d < 1e-6) return;
    const v = ball.body.linvel();
    const force = spec.strength * (1 - d / spec.radius);
    ball.body.setLinvel({
      x: v.x + dx / d * force * dt,
      y: v.y,
      z: v.z + dz / d * force * dt
    }, true);
  };
  const field = (spec, index) => {
    const magnet = {
      spec,
      pulling: false,
      advance: (dt, balls, free) => {
        const phase = (clock.time + index * (pulseEvery / 2)) % pulseEvery;
        magnet.pulling = magnets.energized && phase < pulseOn;
        if (!magnet.pulling) return;
        balls.filter(b => free(b) && onPlayfield(b)).forEach(b => pull(spec, b, dt));
      }
    };
    return magnet;
  };
  const all = specs.map((spec, i) => field(spec, i));
  const magnets = {
    all,
    energized: false,
    advance: (dt, balls, free) => {
      clock.time += dt;
      all.forEach(m => m.advance(dt, balls, free));
    }
  };
  return magnets;
};