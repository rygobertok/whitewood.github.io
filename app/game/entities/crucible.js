/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { config } from "../../config.js";
import { releaseBall } from "./carrier.js";
export const createCrucible = (spec, feed, carrier) => {
  const {
    liftSpeed,
    pourSpeed,
    pourGap,
    tipSeconds,
    releaseSpeed
  } = config.devices.crucible;
  const r = config.ball.radius;
  const [cx, cz] = spec.center;
  const slot = i => [cx + spec.slots[Math.min(i, spec.slots.length - 1)], spec.floor + r, cz];
  const state = {
    tipping: false,
    queue: [],
    wait: 0,
    poured: 0
  };
  const crucible = {
    spec,
    parked: [],
    incoming: [],
    pouring: [],
    tilt: 0,
    outOfPlay: () => state.tipping ? [] : [...crucible.parked, ...crucible.incoming],
    // Lifts the ball held in the feed saucer into the next free slot.
    lock: () => {
      const ball = feed.held;
      if (ball === undefined) return false;
      feed.held = undefined;
      feed.keep = false;
      const target = slot(crucible.parked.length + crucible.incoming.length);
      const [fx, fz] = feed.center;
      crucible.incoming.push(ball);
      carrier.start(ball, [[fx, spec.floor + r + 0.012, fz], [target[0], target[1] + 0.006, target[2]], target], liftSpeed, arrived => {
        crucible.incoming = crucible.incoming.filter(b => b !== arrived);
        crucible.parked.push(arrived);
      });
      return true;
    },
    // Tips the crucible; returns how many balls it will pour.
    pour: () => {
      const count = crucible.parked.length + crucible.incoming.length;
      if (count === 0) return 0;
      state.tipping = true;
      state.wait = tipSeconds;
      state.poured = 0;
      return count;
    },
    clear: () => {
      const gone = [...crucible.parked, ...crucible.incoming, ...crucible.pouring];
      gone.forEach(ball => carrier.drop(ball));
      crucible.parked = [];
      crucible.incoming = [];
      crucible.pouring = [];
      state.queue = [];
      state.tipping = false;
      return gone;
    },
    forget: ball => {
      crucible.parked = crucible.parked.filter(b => b !== ball);
      crucible.incoming = crucible.incoming.filter(b => b !== ball);
      crucible.pouring = crucible.pouring.filter(b => b !== ball);
      state.queue = state.queue.filter(b => b !== ball);
    },
    advance: dt => {
      const goal = state.tipping ? 1 : 0;
      const step = dt / tipSeconds;
      crucible.tilt = goal > crucible.tilt ? Math.min(1, crucible.tilt + step) : Math.max(0, crucible.tilt - step);
      if (!state.tipping) return;
      state.wait -= dt;
      if (state.wait > 0) return;
      // Balls still on their way up join the pour once they land.
      if (crucible.parked.length > 0) {
        state.queue.push(...crucible.parked);
        crucible.parked = [];
      }
      const ball = state.queue.shift();
      if (ball === undefined) {
        if (crucible.incoming.length === 0 && crucible.pouring.length === 0) state.tipping = false;
        return;
      }
      state.wait = pourGap;
      crucible.pouring.push(ball);
      // Alternate balls lean to opposite flippers.
      const side = state.poured % 2 === 0 ? 1 : -1;
      state.poured += 1;
      const p = ball.body.translation();
      const dx = p.x - cx;
      const path = spec.pour.map(([x, z, y]) => [x + dx, y, z]);
      carrier.start(ball, path, pourSpeed, arrived => {
        crucible.pouring = crucible.pouring.filter(b => b !== arrived);
        const end = path[path.length - 1];
        releaseBall(arrived, end, {
          x: spec.release[0] * side * releaseSpeed,
          z: spec.release[1] * releaseSpeed
        });
      });
    }
  };
  return crucible;
};