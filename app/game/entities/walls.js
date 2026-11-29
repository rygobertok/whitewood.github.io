/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: static table geometry from data: the playfield, the glass,
// every wall polyline as thin boxes, rubber posts, and the drain sensor.
import RAPIER from "@dimforge/rapier3d-compat";
import { config } from "../../config.js";
import { withMaterial, yaw } from "../physics.js";
export const segmentsOf = wall => wall.points.slice(1).map((b, i) => {
  const a = wall.points[i];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  return {
    center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    length: Math.hypot(dx, dz),
    angle: Math.atan2(-dz, dx),
    wall
  };
});
export const buildStatic = (world, table, registry) => {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const slab = 0.01;
  const add = (desc, kind, id) => registry.add(world.createCollider(desc, body).handle, {
    kind,
    id
  });
  add(withMaterial(RAPIER.ColliderDesc.cuboid(table.width, slab, table.length).setTranslation(0, -slab, 0), "playfield"), "wall", "playfield");
  add(withMaterial(RAPIER.ColliderDesc.cuboid(table.width, slab, table.length).setTranslation(0, table.glassHeight + slab, 0), "steel"), "wall", "glass");
  table.walls.flatMap(segmentsOf).forEach(({
    center,
    length,
    angle,
    wall
  }) => add(withMaterial(RAPIER.ColliderDesc.cuboid(length / 2 + wall.thickness / 2, wall.height / 2, wall.thickness / 2).setTranslation(center[0], wall.height / 2, center[1]).setRotation(yaw(angle)), wall.material).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), "wall", wall.id));
  const {
    radius,
    height
  } = config.devices.post;
  table.posts.forEach(post => add(withMaterial(RAPIER.ColliderDesc.cylinder(height / 2, radius).setTranslation(post.center[0], height / 2, post.center[1]), "rubber"), "post", post.id));
  const [x1, z1] = table.drain.from;
  const [x2, z2] = table.drain.to;
  add(RAPIER.ColliderDesc.cuboid(Math.abs(x2 - x1) / 2, table.glassHeight / 2, Math.abs(z2 - z1) / 2).setTranslation((x1 + x2) / 2, table.glassHeight / 2, (z1 + z2) / 2).setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), "drain", "drain");
  return body;
};