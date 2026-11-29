/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { config } from "../config.js";
import { createBall } from "./entities/ball.js";
import { createFlipper } from "./entities/flipper.js";
import { buildGates, filterGates } from "./entities/gate.js";
import { buildKickers } from "./entities/kickers.js";
import { createRegistry } from "./entities/parts.js";
import { buildRamps } from "./entities/ramp.js";
import { buildDoors } from "./entities/door.js";
import { createCarrier } from "./entities/carrier.js";
import { createCrucible } from "./entities/crucible.js";
import { buildDiverters } from "./entities/diverter.js";
import { createMagnets } from "./entities/magnets.js";
import { buildSaucers } from "./entities/saucer.js";
import { advanceSpinners, buildSwitches } from "./entities/switches.js";
import { buildTargets, dropTarget, raiseBank } from "./entities/targets.js";
import { buildStatic } from "./entities/walls.js";
import { createPhysics } from "./physics.js";
import { createPlunger } from "./entities/plunger.js";
export const createTableSim = table => {
  const physics = createPhysics(table.pitchDegrees);
  const {
    world
  } = physics;
  const registry = createRegistry();
  const body = buildStatic(world, table, registry);
  const flippers = table.flippers.map(spec => createFlipper(world, spec));
  flippers.forEach(f => registry.add(f.handle, {
    kind: "flipper",
    id: f.spec.id
  }));
  const plunger = createPlunger(world, table);
  const kickers = buildKickers(world, body, table);
  const switches = buildSwitches(world, body, table);
  const targets = buildTargets(world, body, table);
  const gates = buildGates(world, body, table);
  const saucers = buildSaucers(world, body, table);
  const doors = buildDoors(world, body, table.doors);
  const carrier = createCarrier();
  const feed = saucers.find(s => s.part.id === table.crucible?.feed);
  const crucible = table.crucible === undefined || feed === undefined ? undefined : createCrucible(table.crucible, feed, carrier);
  const diverters = buildDiverters(world, body, table.diverters, carrier);
  const magnets = createMagnets(table.magnets);
  const free = ball => !carrier.carrying(ball) && !ball.body.isKinematic();
  // -------------------------------------------------------------------------
  // Ball search
  // -------------------------------------------------------------------------
  const laneX = Math.min(...(table.walls.find(w => w.id === "shooter-lane")?.points ?? [[Infinity, 0]]).map(p => p[0]));
  const mayRest = ball => {
    const p = ball.body.translation();
    if (p.x > laneX) return true;
    return table.flippers.some(f => Math.hypot(p.x - f.pivot[0], p.z - f.pivot[1]) < config.flipper.length + config.ball.radius * 2);
  };
  const stillFor = new Map();
  const search = dt => {
    const {
      after,
      still,
      kick,
      hop
    } = config.search;
    sim.balls.forEach(ball => {
      const v = ball.body.linvel();
      if (!free(ball) || Math.hypot(v.x, v.y, v.z) > still) {
        stillFor.delete(ball);
        return;
      }
      const t = (stillFor.get(ball) ?? 0) + dt;
      stillFor.set(ball, t);
      if (t < after || mayRest(ball)) return;
      stillFor.delete(ball);
      const p = ball.body.translation();
      sim.searches.push({
        x: p.x,
        y: p.y,
        z: p.z,
        time: sim.time
      });
      ball.body.setLinvel({
        x: -Math.sign(p.x) * kick * 0.5,
        y: hop,
        z: -kick
      }, true);
    });
  };
  buildRamps(world, body, table.ramps).forEach(r => registry.add(r.handle, r.part));
  [...kickers, ...switches, ...targets, ...saucers, ...doors, ...diverters].forEach(d => registry.add(d.handle, d.part));
  const kickerOf = new Map(kickers.map(k => [k.handle, k]));
  const switchOf = new Map(switches.map(s => [s.handle, s]));
  const targetOf = new Map(targets.map(t => [t.handle, t]));
  const saucerOf = new Map(saucers.map(s => [s.handle, s]));
  const diverterOf = new Map(diverters.map(d => [d.handle, d]));
  const respond = (handle, ball) => {
    const kicker = kickerOf.get(handle);
    if (kicker !== undefined) {
      if (!kicker.respond(ball)) return undefined;
      kicker.firedAt = sim.time;
      return 1;
    }
    const target = targetOf.get(handle);
    if (target !== undefined) {
      if (target.down) return undefined;
      if (target.part.kind === "drop") dropTarget(target);
      return 1;
    }
    const diverter = diverterOf.get(handle);
    if (diverter !== undefined) return diverter.respond(ball) ? 1 : undefined;
    const saucer = saucerOf.get(handle);
    if (saucer !== undefined) return saucer.capture(ball) ? 1 : undefined;
    return switchOf.get(handle)?.respond(ball) ?? 1;
  };
  // When each ball last touched rubber or a flipper, to hold it down for a
  // moment after (see config.physics.rubberLift).
  const rubbery = new Set(["flipper", "sling", "post", "bumper", "kickback"]);
  const struck = new Map();
  const holdDown = () => {
    const {
      cap,
      window,
      near
    } = config.physics.rubberLift;
    struck.forEach((at, ball) => {
      if (sim.time - at > window || !sim.balls.includes(ball)) {
        struck.delete(ball);
        return;
      }
      if (!free(ball) || ball.body.translation().y > config.ball.radius + near) return;
      const v = ball.body.linvel();
      if (v.y > cap) ball.body.setLinvel({
        x: v.x,
        y: cap,
        z: v.z
      }, true);
    });
  };
  const collide = onEvent => (a, b, started) => {
    if (!started) return;
    const ball = sim.balls.find(x => x.handle === a || x.handle === b);
    if (ball === undefined) return;
    const other = ball.handle === a ? b : a;
    const part = registry.get(other);
    if (part === undefined) return;
    if (rubbery.has(part.kind)) struck.set(ball, sim.time);
    const v = ball.body.linvel();
    const count = respond(other, ball);
    if (count === undefined) return;
    Array.from({
      length: Math.min(count, 12)
    }).forEach(() => onEvent({
      ...part,
      ball,
      speed: Math.hypot(v.x, v.y, v.z)
    }));
  };
  const sim = {
    table,
    physics,
    flippers,
    plunger,
    kickers,
    switches,
    targets,
    gates,
    saucers,
    doors,
    carrier,
    crucible,
    diverters,
    magnets,
    balls: [],
    searches: [],
    live: () => {
      const kept = crucible?.outOfPlay() ?? [];
      return sim.balls.filter(b => !kept.includes(b));
    },
    time: 0,
    step: onEvent => {
      sim.balls.forEach(ball => ball.remember());
      filterGates(gates, sim.balls, world);
      const moving = flippers.some(flipper => flipper.moving()) || plunger.pull > 0;
      const count = moving ? config.physics.flipperSubsteps : 1;
      const dt = config.physics.step / count;
      world.timestep = dt;
      const previous = flippers.map(flipper => flipper.angle);
      const handler = collide(onEvent);
      Array.from({
        length: count
      }).forEach(() => {
        flippers.forEach(flipper => flipper.advance(dt));
        plunger.advance(dt);
        carrier.advance(dt);
        magnets.advance(dt, sim.balls, free);
        physics.step(handler);
        holdDown();
      });
      flippers.forEach((flipper, i) => {
        flipper.previousAngle = previous[i];
      });
      advanceSpinners(switches, config.physics.step);
      saucers.forEach(saucer => saucer.advance(config.physics.step));
      doors.forEach(door => door.advance(config.physics.step, sim.balls));
      diverters.forEach(d => d.advance(config.physics.step));
      crucible?.advance(config.physics.step);
      search(config.physics.step);
      sim.time += config.physics.step;
    },
    hold: (side, held) => flippers.filter(flipper => flipper.spec.side === side).forEach(flipper => {
      flipper.held = held;
    }),
    addBall: (x, z) => {
      const ball = createBall(world, x, z);
      sim.balls = [...sim.balls, ball];
      return ball;
    },
    removeBall: ball => {
      stillFor.delete(ball);
      carrier.drop(ball);
      crucible?.forget(ball);
      saucers.filter(s => s.held === ball).forEach(s => {
        s.held = undefined;
      });
      world.removeRigidBody(ball.body);
      sim.balls = sim.balls.filter(b => b !== ball);
    },
    raiseBank: bank => raiseBank(targets, bank),
    setDiverters: energized => diverters.forEach(d => {
      d.energized = energized;
    }),
    setMagnets: energized => {
      magnets.energized = energized;
    },
    lock: () => crucible?.lock() ?? false,
    pour: () => crucible?.pour() ?? 0,
    clearLock: () => {
      (crucible?.clear() ?? []).forEach(ball => sim.removeBall(ball));
    },
    setDoor: (id, open) => doors.filter(d => d.spec.id === id).forEach(d => d.setOpen(open)),
    destroy: () => physics.destroy()
  };
  return sim;
};