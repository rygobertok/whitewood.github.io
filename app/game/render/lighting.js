/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the machine's own light. General illumination (GI) lamps along
// the rails and arch, a light inside each pop bumper, flasher domes that fire
// in patterns on big moments, and the glow each lit insert spills onto the
// playfield around it. GI goes out on a tilt and warms up in multiball and the
// wizard mode.
import { Container3D, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, PointLight, SphereGeometry, CylinderGeometry } from "@pixi/3d";
import { Texture } from "pixi.js";
import { config } from "../../config.js";
import { tokens } from "../../tokens.js";
import { laddersOf, litNow } from "./lampState.js";
// A soft radial spot, white in the middle and clear at the edge.
export const glowTexture = () => {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g === null) return Texture.WHITE;
  const ramp = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  ramp.addColorStop(0, "rgba(255,255,255,1)");
  ramp.addColorStop(0.25, "rgba(255,255,255,0.55)");
  ramp.addColorStop(0.6, "rgba(255,255,255,0.12)");
  ramp.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = ramp;
  g.fillRect(0, 0, size, size);
  return Texture.from(canvas);
};
// Something to destroy with the view that frees a canvas texture and its
// GPU source together (a plain destroy() leaves the source alive), and never
// the shared white texture `glowTexture` falls back to.
export const ownTexture = texture => ({
  destroy: () => {
    if (texture !== Texture.WHITE) texture.destroy(true);
  }
});
const mix = (a, b, t) => {
  const channel = shift => Math.round((a >> shift & 0xff) * (1 - t) + (b >> shift & 0xff) * t) << shift;
  return channel(16) | channel(8) | channel(0);
};
export const createLighting = (root, sim) => {
  const {
    table
  } = sim;
  const look = config.lighting;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  // -------------------------------------------------------------------------
  // GI: warm pools from lamps low on the playfield
  // -------------------------------------------------------------------------
  const spot = glowTexture();
  keep(ownTexture(spot));
  const plane = keep(new PlaneGeometry({
    width: 1,
    height: 1
  }));
  const gi = look.gi.positions.map(([x, z]) => {
    const material = keep(new FlatMaterial({
      baseColor: tokens.lighting.gi,
      baseColorTexture: spot,
      alphaMode: "blend",
      alpha: look.gi.strength
    }));
    material.state.blendMode = "add";
    material.state.depthMask = false;
    const mesh = new Mesh3D({
      geometry: plane,
      material,
      castShadow: false
    });
    mesh.scale.set(look.gi.pool, look.gi.pool, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, look.gi.height, z);
    root.addChild(mesh);
    return material;
  });
  // Colored washes, like the LED strips under real plastics.
  const accents = look.accents.positions.map(([x, z], i) => {
    const light = new PointLight({
      color: tokens.lighting.accents[i % tokens.lighting.accents.length],
      intensity: look.accents.intensity,
      range: look.accents.range,
      radius: 0.01
    });
    light.position.set(x, look.accents.height, z);
    root.addChild(light);
    return light;
  });
  // -------------------------------------------------------------------------
  // Pop bumpers: a lamp under each cap that blazes when it fires
  // -------------------------------------------------------------------------
  const bumpers = table.bumpers.map((b, i) => {
    const light = new PointLight({
      color: tokens.bumperCap.bulb,
      intensity: 0,
      range: look.bumper.range,
      radius: 0.01
    });
    light.position.set(b.center[0], look.bumper.height, b.center[1]);
    root.addChild(light);
    const kicker = sim.kickers.find(k => k.part.id === b.id);
    return {
      light,
      kicker
    };
  });
  // -------------------------------------------------------------------------
  // Flashers: a tinted plastic dome on a black base, mounted on a steel post
  // down to the playfield, with a light that fires in patterns
  // -------------------------------------------------------------------------
  const dome = keep(new SphereGeometry({
    radius: look.flasherDome,
    widthSegments: 16,
    heightSegments: 10
  }));
  const base = keep(new CylinderGeometry({
    radiusTop: look.flasherDome * 1.05,
    radiusBottom: look.flasherDome * 1.15,
    height: look.flasherDome * 0.5,
    radialSegments: 20
  }));
  const post = keep(new CylinderGeometry({
    radiusTop: 0.0022,
    radiusBottom: 0.0022,
    height: 1,
    radialSegments: 10
  }));
  const black = keep(new Material3D({
    baseColor: 0x0c0c0e,
    roughness: 0.45,
    metallic: 0
  }));
  const steel = keep(new Material3D({
    baseColor: 0xdde1e6,
    roughness: 0.15,
    metallic: 1
  }));
  const flashers = Object.keys(look.flashers).map(name => {
    const spec = look.flashers[name];
    const color = tokens.lighting.flashers[name];
    const material = keep(new Material3D({
      baseColor: mix(color, 0x000000, 0.45),
      roughness: 0.25,
      alphaMode: "blend",
      alpha: 0.85,
      emissive: {
        color,
        strength: 0
      }
    }));
    const [x, z] = spec.at;
    // A flasher built into something else (the launcher's beacon) is its
    // light alone.
    if (!("inside" in spec && spec.inside)) {
      const baseTop = spec.height - look.flasherDome * 0.2;
      const mount = new Mesh3D({
        geometry: base,
        material: black
      });
      mount.position.set(x, baseTop - look.flasherDome * 0.25, z);
      root.addChild(mount);
      const stem = new Mesh3D({
        geometry: post,
        material: steel
      });
      const stemHeight = baseTop - look.flasherDome * 0.5;
      stem.scale.set(1, stemHeight, 1);
      stem.position.set(x, stemHeight / 2, z);
      root.addChild(stem);
      const mesh = new Mesh3D({
        geometry: dome,
        material,
        castShadow: false
      });
      mesh.position.set(x, baseTop, z);
      mesh.scale.set(1, 1.25, 1);
      root.addChild(mesh);
    }
    const light = new PointLight({
      color,
      intensity: 0,
      range: look.flasher.range,
      radius: 0.012
    });
    light.position.set(x, spec.height, z);
    root.addChild(light);
    return {
      name,
      material,
      light,
      level: 0
    };
  });
  const pulses = [];
  const clock = {
    now: 0
  };
  const strobe = (names, count, gap, length = look.flasher.pulse) => Array.from({
    length: count
  }).forEach((_, i) => pulses.push({
    names,
    at: clock.now + i * gap,
    length
  }));
  const chase = (names, rounds, gap) => Array.from({
    length: rounds * names.length
  }).forEach((_, i) => pulses.push({
    names: [names[i % names.length]],
    at: clock.now + i * gap,
    length: look.flasher.pulse
  }));
  const all = ["furnace", "arch", "left", "right"];
  // GI flicker: on the biggest moments the general illumination drops out
  // in short beats while the flashers fire, as a real machine does.
  const blackouts = [];
  const flicker = (beats, gap) => Array.from({
    length: beats
  }).forEach((_, i) => blackouts.push({
    at: clock.now + i * gap,
    length: gap * 0.5
  }));
  const flash = key => {
    if (key === "jackpot" || key === "superJackpot" || key === "multiball" || key === "wizard" || key === "extraBall") flicker(key === "jackpot" ? 3 : 6, 0.12);
    switch (key) {
      case "multiball":
        chase(all, 4, 0.09);
        strobe(all, 4, 0.16);
        return;
      case "superJackpot":
        strobe(all, 10, 0.1);
        return;
      case "jackpot":
        strobe(["furnace", "arch"], 3, 0.12);
        return;
      case "ballLocked":
      case "doorOpen":
        strobe(["furnace"], 3, 0.14);
        return;
      case "modeStart":
      case "modeComplete":
        chase(["left", "arch", "right", "furnace"], 2, 0.1);
        return;
      case "wizard":
        chase(all, 8, 0.08);
        return;
      case "skillShot":
      case "deadEnd":
        strobe(["arch"], 2, 0.15);
        return;
      case "extraBall":
      case "shootAgain":
        strobe(all, 2, 0.2);
        return;
      case "combo":
        strobe(["left", "right"], 1, 0.1);
        return;
      default:
    }
  };
  // -------------------------------------------------------------------------
  // Insert glow: light spilling through each lit insert onto the playfield
  // -------------------------------------------------------------------------
  const ladders = laddersOf(table.lamps);
  const glows = table.lamps.map(lamp => {
    const material = keep(new FlatMaterial({
      baseColor: tokens.lamps.tones[lamp.tone],
      baseColorTexture: spot,
      alphaMode: "blend",
      alpha: 0
    }));
    material.state.blendMode = "add";
    material.state.depthMask = false;
    const mesh = new Mesh3D({
      geometry: plane,
      material,
      castShadow: false
    });
    const size = lamp.size * config.inserts.scale * look.glow.spread;
    mesh.scale.set(size, size, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(lamp.center[0], look.glow.height, lamp.center[1]);
    root.addChild(mesh);
    return {
      lamp,
      material,
      level: 0
    };
  });
  // -------------------------------------------------------------------------
  // Hit pulses: a pool of additive glow quads, each a burst that blooms out
  // and fades where something was hit
  // -------------------------------------------------------------------------
  const pulseLook = look.pulse;
  const pulses2 = Array.from({
    length: pulseLook.pool
  }, () => {
    const material = keep(new FlatMaterial({
      baseColor: 0xffffff,
      baseColorTexture: spot,
      alphaMode: "blend",
      alpha: 0
    }));
    material.state.blendMode = "add";
    material.state.depthMask = false;
    const mesh = new Mesh3D({
      geometry: plane,
      material,
      castShadow: false
    });
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    root.addChild(mesh);
    return {
      mesh,
      material,
      start: -1,
      size: 0,
      strength: 0,
      length: 0
    };
  });
  const queued = [];
  const pulse = (x, y, z, color, size, strength, length, delay = 0) => queued.push({
    at: clock.now + delay,
    x,
    y,
    z,
    color,
    size,
    strength,
    length
  });
  const bumperColor = new Map(table.bumpers.map(b => [b.id, tokens.bumperCap.light]));
  const hit = (kind, id, at) => {
    const c = pulseLook.colors;
    switch (kind) {
      case "bumper":
        strobe(["arch"], 1, 0.1, 0.05);
        pulse(at.x, 0.002, at.z, bumperColor.get(id) ?? c.warm, 0.4, 1, 0.32);
        return;
      case "sling":
        strobe([at.x < 0 ? "left" : "right"], 1, 0.1, 0.05);
        pulse(at.x, 0.002, at.z, c.red, 0.2, 1, 0.26);
        return;
      case "standup":
      case "door":
      case "saucer":
        pulse(at.x, 0.002, at.z, c.warm, 0.16, 1, 0.32);
        return;
      case "rollover":
        pulse(at.x, 0.002, at.z, c.white, 0.1, 1, 0.24);
        return;
      case "ramp":
        {
          strobe(["left", "right"], 2, 0.1, 0.06);
          // A chase of light up the whole ramp, from its mouth to the top.
          const ramp = table.ramps.find(r => r.id === id);
          if (ramp === undefined) return;
          const steps = 12;
          Array.from({
            length: steps
          }).forEach((_, i) => {
            const point = ramp.path[Math.floor(i / steps * (ramp.path.length - 1))];
            pulse(point[0], point[2] + 0.004, point[1], c.warm, 0.13, 1, 0.3, i * 0.035);
          });
          return;
        }
      default:
    }
  };
  const ease = (level, goal, dt, up, down) => goal > level ? Math.min(goal, level + dt / up) : Math.max(goal, level - dt / down);
  return {
    sync: (time, lamps, hud) => {
      const dt = Math.min(0.1, Math.max(0, time - clock.now));
      clock.now = time;
      // GI: out on a tilt, warmer and breathing in multiball and the wizard.
      const tilted = hud?.tilted ?? false;
      const fever = hud?.multiball === true || hud?.mode?.name === config.saucer.wizardName;
      const breath = fever ? 0.85 + 0.15 * Math.sin(time * 6) : 1;
      const giColor = fever ? tokens.lighting.giFever : tokens.lighting.gi;
      const outs = blackouts.filter(b => time < b.at + b.length);
      blackouts.splice(0, blackouts.length, ...outs);
      const dark = outs.some(b => time >= b.at);
      gi.forEach(material => {
        material.alpha = tilted || dark ? 0 : look.gi.strength * breath;
        material.baseColor = giColor;
      });
      accents.forEach(light => {
        light.intensity = tilted || dark ? 0 : look.accents.intensity;
      });
      // Bumpers.
      bumpers.forEach(({
        light,
        kicker
      }) => {
        const since = kicker === undefined || kicker.firedAt < 0 ? Infinity : sim.time - kicker.firedAt;
        light.intensity = look.bumper.idle + Math.max(0, 1 - since / look.bumper.fade) * look.bumper.intensity;
      });
      // Flashers.
      const live = pulses.filter(p => time < p.at + p.length);
      pulses.splice(0, pulses.length, ...live);
      flashers.forEach(f => {
        const goal = live.some(p => p.names.includes(f.name) && time >= p.at) ? 1 : 0;
        // The furnace flasher burns, flickering, while the crucible pours.
        const pour = f.name === "furnace" && (sim.crucible?.tilt ?? 0) > 0.05 ? 0.75 + 0.25 * Math.sin(time * 40) : 0;
        f.level = ease(f.level, Math.max(goal, pour), dt, 0.02, 0.12);
        f.light.intensity = f.level * look.flasher.intensity;
        if (f.material.emissive) f.material.emissive.strength = 0.25 + f.level * look.flasher.dome;
      });
      // Hit pulses: start the queued ones on free quads, bloom and fade.
      queued.filter(q => q.at <= time).forEach(q => {
        queued.splice(queued.indexOf(q), 1);
        const free = pulses2.find(p => p.start < 0) ?? pulses2.reduce((a, b) => a.start < b.start ? a : b);
        free.start = time;
        free.size = q.size;
        free.strength = q.strength;
        free.length = q.length;
        free.material.baseColor = q.color;
        free.mesh.position.set(q.x, q.y, q.z);
        free.mesh.visible = true;
      });
      pulses2.forEach(p => {
        if (p.start < 0) return;
        const t = (time - p.start) / p.length;
        if (t >= 1) {
          p.start = -1;
          p.mesh.visible = false;
          p.material.alpha = 0;
          return;
        }
        const grow = 0.55 + 0.45 * Math.sqrt(t);
        p.mesh.scale.set(p.size * grow, p.size * grow, 1);
        p.material.alpha = p.strength * (1 - t) ** 1.5;
      });
      // Insert glow follows the lamps the inserts show.
      glows.forEach(g => {
        const lit = litNow(g.lamp, lamps, time, ladders);
        g.level = ease(g.level, lit ? 1 : 0, dt, 0.03, 0.09);
        g.material.alpha = g.level * look.glow.strength;
      });
    },
    flash,
    hit,
    destroy: () => owned.forEach(item => item.destroy())
  };
};