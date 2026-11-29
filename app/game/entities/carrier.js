/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: moves a ball along a fixed path as a kinematic body, the way an
// up-kicker, a chute or a tipping cup moves it, then hands it to `arrive`.
import RAPIER from "@dimforge/rapier3d-compat";
const pointAt = (points, distance) => {
  const walk = (i, left) => {
    if (i >= points.length - 1) return null;
    const a = points[i];
    const b = points[i + 1];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (left > length) return walk(i + 1, left - length);
    const t = length === 0 ? 1 : left / length;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  return walk(0, distance);
};
export const createCarrier = () => {
  const trips = [];
  return {
    carrying: ball => trips.some(t => t.ball === ball),
    start: (ball, points, speed, arrive) => {
      ball.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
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
      const p = ball.body.translation();
      trips.push({
        ball,
        points: [[p.x, p.y, p.z], ...points],
        speed,
        travelled: 0,
        arrive
      });
    },
    advance: dt => {
      const done = trips.filter(trip => {
        trip.travelled += trip.speed * dt;
        const at = pointAt(trip.points, trip.travelled);
        const [x, y, z] = at ?? trip.points[trip.points.length - 1];
        trip.ball.body.setNextKinematicTranslation({
          x,
          y,
          z
        });
        return at === null;
      });
      done.forEach(trip => {
        trips.splice(trips.indexOf(trip), 1);
        trip.arrive(trip.ball);
      });
    },
    drop: ball => {
      const i = trips.findIndex(t => t.ball === ball);
      if (i >= 0) trips.splice(i, 1);
    }
  };
};
export const releaseBall = (ball, at, velocity) => {
  ball.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
  ball.body.setTranslation({
    x: at[0],
    y: at[1],
    z: at[2]
  }, true);
  ball.body.setLinvel({
    x: velocity.x,
    y: 0,
    z: velocity.z
  }, true);
};