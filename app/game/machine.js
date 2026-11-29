/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the machine the rules command, as table actions on the
// simulation: serving and auto-launching balls, the kickback, the door, the
// lock and its release, the diverter, the magnets and the tilt. Shared by the
// game loop and the rules-on-physics test, so both run the same wiring.
import { config } from "../config.js";
// The ball in the shooter lane, if any.
export const laneBall = sim => sim.balls.find(ball => {
  const p = ball.body.translation();
  const [lx, lz] = sim.table.launch;
  return Math.hypot(p.x - lx, p.z - lz) < config.plunger.laneReach;
});
// The ball resting in the shooter lane, ready to plunge.
export const restingInLane = sim => {
  const ball = laneBall(sim);
  const v = ball?.body.linvel();
  return v !== undefined && Math.hypot(v.x, v.z) < 0.3 ? ball : undefined;
};
export const createMachine = (sim, state) => ({
  serve: () => {
    sim.addBall(sim.table.launch[0], sim.table.launch[1]);
  },
  autoLaunch: () => {
    const s = state();
    if (s !== null) s.launches += 1;
  },
  removeBall: ball => sim.removeBall(ball),
  ballsInPlay: () => sim.live().length + (state()?.launches ?? 0),
  armKickback: armed => sim.kickers.filter(k => k.part.kind === "kickback").forEach(k => {
    k.armed = armed;
  }),
  setDoor: open => sim.doors.filter(door => door.wanted !== open).forEach(door => door.setOpen(open)),
  lockBall: () => sim.lock(),
  pourLock: () => sim.pour(),
  clearLock: () => sim.clearLock(),
  setDiverter: energized => sim.setDiverters(energized),
  setMagnets: energized => sim.setMagnets(energized),
  setTilted: tilted => {
    const s = state();
    if (s !== null) s.tilted = tilted;
    sim.kickers.filter(k => k.part.kind !== "kickback").forEach(k => {
      k.armed = !tilted;
    });
    if (tilted) {
      sim.hold("left", false);
      sim.hold("right", false);
    }
  }
});
// Launches one ball owed by auto-launch once the shooter lane is clear;
// returns the ball launched, if any.
export const autoLaunchStep = (sim, state) => {
  if (state.launches === 0 || laneBall(sim) !== undefined) return undefined;
  state.launches -= 1;
  const ball = sim.addBall(sim.table.launch[0], sim.table.launch[1]);
  ball.body.setLinvel({
    x: 0,
    y: 0,
    z: -config.plunger.autoSpeed
  }, true);
  return ball;
};