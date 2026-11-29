/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: a flying saucer hovering in an upper corner (there is one in
// each), behind the arch where the ball never goes, as in a 1950s invasion picture: a polished
// chrome lens with a green glass dome over a lit cabin and a ring of running
// lights round its rim, carried on a slim clear acrylic stand. It bobs and
// turns at rest; its lights chase on hits; a lock or a big moment throws a
// tractor beam down onto the playfield; in multiball and the Invasion it
// rises, wobbles and blazes. When the launcher's missile strikes it, it
// flashes, lurches and smokes for a moment. Lights are unlit materials and
// the beam one additive cone, so they cost no lighting.
import { Container3D, FlatMaterial, Material3D, Mesh3D, SphereGeometry } from "@pixi/3d";
import { config } from "../../config.js";
import { lathe } from "./shapes.js";
export const mix = (a, b, t) => {
  const channel = shift => Math.round((a >> shift & 255) * (1 - t) + (b >> shift & 255) * t) << shift;
  return channel(16) | channel(8) | channel(0);
};
export const createFlyingSaucer = (root, at,
// Offsets its bob, wobble and light chase, so two saucers never move in step.
phase = 0) => {
  const look = config.saucer;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  const upright = mesh => {
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const R = look.radius;
  const [x, z] = at;
  const chrome = keep(new Material3D({
    baseColor: 0xa9b0b9,
    roughness: 0.34,
    metallic: 1
  }));
  const glass = keep(new Material3D({
    baseColor: 0x5fd8b0,
    roughness: 0.05,
    metallic: 0,
    alphaMode: "blend",
    alpha: 0.62,
    clearcoat: {
      factor: 1,
      roughness: 0.01
    }
  }));
  const acrylic = keep(new Material3D({
    baseColor: 0xf4f8fb,
    roughness: 0.02,
    metallic: 0,
    alphaMode: "blend",
    alpha: 0.28
  }));
  const black = keep(new Material3D({
    baseColor: 0x0d0d0f,
    roughness: 0.4,
    metallic: 0
  }));
  const stand = new Container3D();
  stand.position.set(x, 0, z);
  root.addChild(stand);
  stand.addChild(upright(new Mesh3D({
    geometry: keep(lathe([[0, 0], [0.018, 0], [0.018, 0.002], [0.016, 0.003], [0, 0.003]], 24)),
    material: black
  })));
  const rod = upright(new Mesh3D({
    geometry: keep(lathe([[0, 0], [0.0026, 0], [0.0026, 1], [0, 1]], 12)),
    material: acrylic,
    castShadow: false
  }));
  stand.addChild(rod);
  const craft = new Container3D();
  stand.addChild(craft);
  // The hull: a wide shallow lens with a raised rim band and a belly pod,
  // turned as one profile (radius, height) from the bottom up.
  craft.addChild(upright(new Mesh3D({
    geometry: keep(lathe([[0, -R * 0.3], [R * 0.26, -R * 0.3], [R * 0.33, -R * 0.2], [R * 0.6, -R * 0.15], [R * 0.9, -R * 0.06], [R, -R * 0.01], [R, R * 0.03], [R * 0.93, R * 0.08], [R * 0.62, R * 0.17], [R * 0.44, R * 0.21], [0, R * 0.21]], 64)),
    material: chrome,
    // A hovering hull's shadow lands far from it on the wood and reads
    // as a stain; the stand's foot keeps its own.
    castShadow: false
  })));
  const cabinMaterial = keep(new FlatMaterial({
    baseColor: look.cabin
  }));
  const cabin = new Mesh3D({
    geometry: keep(new SphereGeometry({
      radius: R * 0.3,
      widthSegments: 20,
      heightSegments: 12
    })),
    material: cabinMaterial,
    castShadow: false
  });
  cabin.position.y = R * 0.2;
  cabin.scale.set(1, 0.85, 1);
  craft.addChild(cabin);
  const dome = upright(new Mesh3D({
    geometry: keep(lathe(Array.from({
      length: 13
    }, (_, k) => {
      const a = k / 12 * (Math.PI / 2);
      return [Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.5];
    }), 40)),
    material: glass,
    castShadow: false
  }));
  dome.position.y = R * 0.2;
  craft.addChild(dome);
  const bulb = keep(new SphereGeometry({
    radius: R * 0.075,
    widthSegments: 10,
    heightSegments: 6
  }));
  const lights = Array.from({
    length: look.lights
  }, (_, i) => {
    const a = i / look.lights * Math.PI * 2;
    const material = keep(new FlatMaterial({
      baseColor: look.lightOff
    }));
    const mesh = new Mesh3D({
      geometry: bulb,
      material,
      castShadow: false
    });
    mesh.position.set(Math.cos(a) * R * 0.95, R * 0.02, Math.sin(a) * R * 0.95);
    craft.addChild(mesh);
    return material;
  });
  // The tractor beam: a cone of light from the belly to the playfield.
  const beamMaterial = keep(new FlatMaterial({
    baseColor: look.beam,
    alphaMode: "blend",
    alpha: 0
  }));
  beamMaterial.state.blendMode = "add";
  beamMaterial.state.depthMask = false;
  const beam = upright(new Mesh3D({
    geometry: keep(lathe([[R * 0.24, 0], [R * 1.3, -1]], 32)),
    material: beamMaterial,
    castShadow: false
  }));
  craft.addChild(beam);
  const state = {
    last: 0,
    spin: 0,
    rise: 0,
    chaseUntil: -1,
    beamUntil: -1,
    struckAt: -99
  };
  return {
    flash: key => {
      if (key === "ballLocked" || key === "lockLit" || key === "multiball" || key === "wizard") state.beamUntil = state.last + look.beamTime;
      if (key === "modeStart" || key === "modeComplete" || key === "extraBall") state.chaseUntil = state.last + 1.6;
    },
    hit: kind => {
      if (kind === "bumper" || kind === "sling" || kind === "ramp") state.chaseUntil = Math.max(state.chaseUntil, state.last + 0.35);
    },
    struck: () => {
      state.struckAt = state.last;
    },
    target: () => [x, craft.position.y, z],
    sync: (time, hud) => {
      const dt = Math.min(0.1, Math.max(0, time - state.last));
      state.last = time;
      const fever = hud?.multiball === true || hud?.mode?.name === look.wizardName;
      state.rise += ((fever ? 1 : 0) - state.rise) * Math.min(1, dt * 2);
      const chasing = time < state.chaseUntil || fever;
      const beaming = time < state.beamUntil;
      // A missile strike: a lurch that rings down over a second.
      const since = time - state.struckAt;
      const jolt = since >= 0 && since < 1.2 ? Math.exp(-since * 3.5) : 0;
      const height = look.height + state.rise * look.lift;
      const t = time + phase;
      const bob = Math.sin(t * 1.6) * look.bob;
      craft.position.y = height + bob + jolt * 0.004;
      state.spin += dt * (0.4 + state.rise * 2.4 + jolt * 8);
      craft.rotation.y = state.spin;
      const wobble = state.rise * 0.18 + jolt * 0.35;
      craft.rotation.x = look.bank + Math.sin(t * (3.1 + jolt * 20)) * (0.03 + wobble);
      craft.rotation.z = Math.cos(t * (2.7 + jolt * 18)) * (0.03 + wobble);
      rod.scale.set(1, 1, craft.position.y - R * 0.3);
      const n = lights.length;
      const head = t * (chasing ? 14 : 3) % n;
      lights.forEach((material, i) => {
        const d = Math.min(Math.abs(i - head), n - Math.abs(i - head));
        const on = jolt > 0.2 ? Math.random() < 0.5 ? 1 : 0 : chasing ? Math.max(0, 1 - d / 2.5) : d < 1 ? 0.8 : 0.12;
        material.baseColor = mix(look.lightOff, look.lightOn, on);
      });
      cabinMaterial.baseColor = mix(mix(look.cabin, look.cabinHot, Math.min(1, state.rise + (beaming ? 0.6 : 0.2))), 0xffffff, jolt);
      beam.scale.set(1, 1, craft.position.y - R * 0.3);
      beam.position.y = -R * 0.3;
      beamMaterial.alpha = beaming ? look.beamAlpha * (0.75 + 0.25 * Math.sin(time * 30)) : 0;
      beam.visible = beaming;
    },
    destroy: () => owned.forEach(item => item.destroy())
  };
};