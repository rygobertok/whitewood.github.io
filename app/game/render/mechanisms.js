/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: draws the table's mechanisms (the ramp diverter and its wire chute, magnet inserts, and the supports that
// carry the wire ramps' far ends) and animates them from simulation state.
import { Container3D, CubeGeometry, SphereGeometry, FlatMaterial, Material3D, Mesh3D, PlaneGeometry } from "@pixi/3d";
import { glowTexture, ownTexture } from "./lighting.js";
import { config } from "../../config.js";
import { tokens } from "../../tokens.js";
import { railLine, wireOf, wireRails } from "../entities/ramp.js";
import { tube } from "./shapes.js";
export const createMechanismsView = (root, sim, materials) => {
  const {
    table
  } = sim;
  const look = config.mechanismLook;
  const r = config.ball.radius;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  const box = keep(new CubeGeometry({
    width: 1,
    height: 1,
    depth: 1
  }));
  const sphere = keep(new SphereGeometry({
    radius: 0.5,
    widthSegments: 10,
    heightSegments: 8
  }));
  // A box stretched between two points, for bars and supports.
  const bar = (a, b, thickness, material) => {
    const holder = new Container3D();
    holder.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    holder.rotation.y = Math.atan2(-dz, dx);
    holder.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
    const mesh = new Mesh3D({
      geometry: box,
      material
    });
    mesh.scale.set(Math.hypot(dx, dy, dz), thickness, thickness);
    holder.addChild(mesh);
    root.addChild(holder);
    return holder;
  };
  const block = (parent, material, [x, y, z], [w, h, d]) => {
    const mesh = new Mesh3D({
      geometry: box,
      material
    });
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.addChild(mesh);
    return mesh;
  };
  // -------------------------------------------------------------------------
  // Diverters: a steel flap at the gate and a two-rail wire chute
  // -------------------------------------------------------------------------
  const diverters = sim.diverters.map(d => {
    const ramp = table.ramps.find(x => x.id === d.spec.ramp);
    const chute = {
      id: d.spec.id,
      path: [d.spec.at, ...d.spec.chute].map(([x, z, y]) => [x, z, y - r]),
      width: 0.03,
      wallHeight: 0.02,
      switchAt: 0
    };
    wireRails(chute).forEach(points => root.addChild(new Mesh3D({
      geometry: keep(tube(points, config.devices.wire.radius, 6)),
      material: materials.steel
    })));
    const [x, z, y] = d.spec.at;
    const holder = new Container3D();
    holder.position.set(x, y, z);
    const next = ramp?.path.find(p => Math.hypot(p[0] - x, p[1] - z) > 0.01);
    holder.rotation.y = next === undefined ? 0 : Math.atan2(-(next[1] - z), next[0] - x);
    root.addChild(holder);
    const flap = new Container3D();
    flap.position.z = -0.015;
    holder.addChild(flap);
    block(flap, materials.steel, [0.012, 0.012, 0], [0.024, 0.022, 0.0015]);
    return {
      flap,
      diverter: d
    };
  });
  // -------------------------------------------------------------------------
  // Magnets sit under the playfield, out of sight; a pulling magnet shows as
  // a cold glow through the playfield above it.
  const spot = glowTexture();
  keep(ownTexture(spot));
  const plane = keep(new PlaneGeometry({
    width: 1,
    height: 1
  }));
  const magnets = sim.magnets.all.map(m => {
    const material = keep(new FlatMaterial({
      baseColor: tokens.magnet.glow,
      baseColorTexture: spot,
      alphaMode: "blend",
      alpha: 0
    }));
    material.state.blendMode = "add";
    material.state.depthMask = false;
    const [x, z] = m.spec.center;
    const size = m.spec.radius * 2.4;
    const disc = new Mesh3D({
      geometry: plane,
      material,
      castShadow: false
    });
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.0014, z);
    disc.scale.set(size, size, 1);
    root.addChild(disc);
    return {
      material,
      magnet: m
    };
  });
  // -------------------------------------------------------------------------
  // Wire supports: the plastic ramp carries each wire's start; its far end
  // sits on a standoff over the nearest guide post, with a short bracket
  // -------------------------------------------------------------------------
  table.ramps.forEach(ramp => {
    const wire = wireOf(ramp);
    if (wire === null || table.posts.length === 0) return;
    const [spread, lift] = config.devices.wire.rails[0];
    const sides = [railLine(wire, spread, lift), railLine(wire, -spread, lift)];
    const ends = sides.map(line => line[line.length - 1]);
    const end = [(ends[0][0] + ends[1][0]) / 2, ends[0][1] - config.devices.wire.radius, (ends[0][2] + ends[1][2]) / 2];
    const post = table.posts.reduce((best, p) => Math.hypot(p.center[0] - end[0], p.center[1] - end[2]) < Math.hypot(best.center[0] - end[0], best.center[1] - end[2]) ? p : best);
    const [px, pz] = post.center;
    const {
      standoff
    } = look.supports;
    bar([px, config.devices.post.height, pz], [px, end[1], pz], standoff, materials.steel);
    bar([px, end[1], pz], end, standoff * 0.8, materials.steel);
    // A cross piece under the wire's end joins the two bottom wires.
    bar([ends[0][0], end[1], ends[0][2]], [ends[1][0], end[1], ends[1][2]], standoff * 0.8, materials.steel);
  });
  return {
    sync: () => {
      diverters.forEach(({
        flap,
        diverter
      }) => {
        flap.rotation.y = diverter.swing * (Math.PI / 3);
      });
      magnets.forEach(({
        material,
        magnet
      }) => {
        material.alpha = magnet.pulling ? tokens.magnet.on : 0;
      });
    },
    destroy: () => owned.forEach(item => item.destroy())
  };
};