/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the side-wall lamps: a row of marquee bulbs down each inner
// wall, each a round bulb in a chrome cup, with a soft glow around it and
// a pool of light thrown onto the wood beside the wall. They run like the
// sign over a picture house: a slow marquee walk at rest, a comet up the walls
// on big moments, a hammering marquee in multiball, saucer green
// during the Invasion, dark on a tilt. Bulbs heat and cool like filaments
// rather than switching. Every lit surface is unlit or additive, so a row of
// them costs no lighting.
import { Container3D, FlatMaterial, Material3D, Mesh3D, PlaneGeometry } from "@pixi/3d";
import { config } from "../../config.js";
import { glowTexture, ownTexture } from "./lighting.js";
import { lathe } from "./shapes.js";
const mix = (a, b, t) => {
  const channel = shift => Math.round((a >> shift & 255) * (1 - t) + (b >> shift & 255) * t) << shift;
  return channel(16) | channel(8) | channel(0);
};
// A bulb's glass by heat: dark glass, then its color, then near white as the
// filament runs hot.
const bulbColor = (dark, hue, hot, level) => level < 0.75 ? mix(dark, hue, level / 0.75) : mix(hue, hot, (level - 0.75) / 0.25);
export const createToys = (root, table) => {
  const look = config.toys.wallLamps;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  const additive = material => {
    material.state.blendMode = "add";
    material.state.depthMask = false;
    return material;
  };
  const chrome = keep(new Material3D({
    baseColor: 0xcfd4da,
    roughness: 0.18,
    metallic: 1
  }));
  const S = look.socket;
  // The socket: a chrome cup with a rolled lip, turned from one profile
  // (radius, height off the wall).
  const cup = keep(lathe([[S * 0.62, S * 0.1], [S, S * 0.14], [S * 1.06, S * 0.3], [S * 0.98, S * 0.42], [S * 0.86, S * 0.38], [S * 0.7, S * 0.3]], 24));
  // The bulb: a round G-type globe on a short neck.
  const B = look.bulb;
  const bulb = keep(lathe([[0, S * 0.25], [B * 0.45, S * 0.25], ...Array.from({
    length: 10
  }, (_, k) => {
    const a = -Math.PI / 2 + 0.5 + k / 9 * (Math.PI - 0.5);
    return [Math.cos(a) * B, S * 0.25 + B * 0.9 + Math.sin(a) * B];
  })], 18));
  const glow = glowTexture();
  keep(ownTexture(glow));
  const plane = keep(new PlaneGeometry({
    width: 1,
    height: 1
  }));
  const lamps = [-1, 1].flatMap(side => Array.from({
    length: look.count
  }, (_, i) => {
    // 0 at the bottom of the wall, 1 at the top, toward the top of the table.
    const t = i / (look.count - 1);
    const z = look.to + (look.from - look.to) * t;
    const holder = new Container3D();
    holder.position.set(side * (table.width / 2 - 0.0005), look.height, z);
    // Facing into the table from the wall.
    holder.rotation.z = side * (Math.PI / 2);
    root.addChild(holder);
    holder.addChild(new Mesh3D({
      geometry: cup,
      material: chrome,
      castShadow: false
    }));
    const glass = keep(new FlatMaterial({
      baseColor: look.dark
    }));
    holder.addChild(new Mesh3D({
      geometry: bulb,
      material: glass,
      castShadow: false
    }));
    // The glow, a soft spot across the bulb.
    const halo = keep(additive(new FlatMaterial({
      baseColor: look.color,
      baseColorTexture: glow,
      alphaMode: "blend",
      alpha: 0
    })));
    const haloMesh = new Mesh3D({
      geometry: plane,
      material: halo,
      castShadow: false
    });
    // Laid flat over the bulb, so the camera above sees it face on.
    haloMesh.rotation.x = -Math.PI / 2;
    haloMesh.position.set(side * (table.width / 2 - S * 0.25 - B * 1.4), look.height + B * 0.4, z);
    haloMesh.scale.set(look.halo, look.halo, 1);
    root.addChild(haloMesh);
    // The spill: the light it throws on the wood beside the wall.
    const spill = keep(additive(new FlatMaterial({
      baseColor: look.color,
      baseColorTexture: glow,
      alphaMode: "blend",
      alpha: 0
    })));
    const spillMesh = new Mesh3D({
      geometry: plane,
      material: spill,
      castShadow: false
    });
    spillMesh.rotation.x = -Math.PI / 2;
    spillMesh.position.set(side * (table.width / 2 - look.spill[0] * 0.32), 0.0018, z);
    spillMesh.scale.set(look.spill[0], look.spill[1], 1);
    root.addChild(spillMesh);
    return {
      glass,
      halo,
      spill,
      t,
      i,
      side,
      level: 0
    };
  }));
  const state = {
    last: 0,
    cometAt: -99,
    sparkleUntil: -1
  };
  return {
    flash: key => {
      if (key === "jackpot" || key === "superJackpot" || key === "multiball" || key === "wizard" || key === "modeStart" || key === "modeComplete" || key === "extraBall" || key === "ballLocked" || key === "skillShot") state.cometAt = state.last;
      if (key === "superJackpot" || key === "wizard" || key === "extraBall") state.sparkleUntil = state.last + look.chase;
    },
    sync: (time, hud) => {
      const dt = Math.min(0.1, Math.max(0, time - state.last));
      state.last = time;
      const invasion = hud?.mode?.name === config.saucer.wizardName;
      const fever = hud?.multiball === true || invasion;
      const dark = hud?.tilted === true || hud?.phase === "over";
      const hue = invasion ? look.invasion : look.color;
      // The comet: a bright head running up the walls with a fading tail,
      // three passes, toward the top of the table.
      const since = time - state.cometAt;
      const comet = since >= 0 && since < look.chase;
      const sparkle = time < state.sparkleUntil;
      const step = Math.floor(time * (fever ? 9 : 2.2));
      lamps.forEach(lamp => {
        let target;
        if (dark) target = 0;else if (comet) {
          const head = since / look.chase * 3 % 1;
          const behind = head * 1.25 - lamp.t;
          target = behind >= 0 && behind < 0.35 ? 1 - behind / 0.35 : fever ? 0.3 : 0.1;
          if (sparkle && (lamp.i * 7 + step * 3) % 5 === 0) target = 1;
        } else if (fever)
          // A hammering marquee: alternate bulbs, opposite on each wall.
          target = (lamp.i + step + (lamp.side > 0 ? 1 : 0)) % 2 === 0 ? 1 : 0.18;
          // At rest: the picture-house walk, every third bulb lit.
        else target = (lamp.i + step) % 3 === 0 ? 0.72 : 0.16;
        // A filament heats fast and cools slower.
        const rate = target > lamp.level ? look.heat : look.cool;
        lamp.level += (target - lamp.level) * Math.min(1, dt * rate);
        const level = lamp.level;
        lamp.glass.baseColor = bulbColor(look.dark, hue, look.hot, level);
        lamp.halo.baseColor = hue;
        lamp.halo.alpha = look.haloAlpha * level * level;
        lamp.spill.baseColor = hue;
        lamp.spill.alpha = look.spillAlpha * level * level;
      });
    },
    destroy: () => owned.forEach(item => item.destroy())
  };
};