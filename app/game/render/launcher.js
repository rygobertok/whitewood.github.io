/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the army's missile launcher behind the center scoop, as the
// military fights back in a 1950s invasion picture. An olive-drab deck on a
// pedestal carries a turret: a yoke and an elevating cradle with two white
// missiles (chrome noses, red fins) on launch rails, and an amber warning
// beacon (the furnace flasher's light). It is the ball lock: a ball the
// scoop takes for a lock is hoisted up between two guide rods into the ammo
// tray at the deck's front, where it sits in plain view and an amber lamp
// lights for it; at multiball the cradle rears up and the tray fires its
// balls back into play in a burst of flame and smoke. On a jackpot the turret
// swings round to the saucer and fires a missile at it, trailing smoke. At
// rest it scans the sky slowly; in multiball and the Invasion, quickly. The
// fire, smoke and missile flight are drawing only: nothing here touches the
// ball.
import { Container3D, CubeGeometry, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, SphereGeometry } from "@pixi/3d";
import { CanvasSource, Texture } from "pixi.js";
import { config } from "../../config.js";
import { mix } from "./flyingSaucer.js";
import { glowTexture, ownTexture } from "./lighting.js";
import { lathe } from "./shapes.js";
// Black and yellow hazard stripes, for the ammo tray's lip.
const stripes = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 16;
  const g = canvas.getContext("2d");
  if (g !== null) {
    g.fillStyle = "#15130f";
    g.fillRect(0, 0, 128, 16);
    g.fillStyle = `#${config.launcher.stripe.toString(16).padStart(6, "0")}`;
    for (let x = -16; x < 144; x += 16) {
      g.beginPath();
      g.moveTo(x, 16);
      g.lineTo(x + 8, 0);
      g.lineTo(x + 16, 0);
      g.lineTo(x + 8, 16);
      g.closePath();
      g.fill();
    }
  }
  return new Texture({
    source: new CanvasSource({
      resource: canvas,
      autoGenerateMipmaps: true,
      scaleMode: "linear"
    })
  });
};
export const createLauncher = (root, sim, aim) => {
  const spec = sim.table.crucible;
  if (spec === undefined) return undefined;
  const look = config.launcher;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  const upright = mesh => {
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const r = config.ball.radius;
  const [cx, cz] = look.center;
  const deck = look.deck;
  const feed = sim.table.saucers.find(s => s.id === spec.feed);
  const [fx, fz] = feed?.center ?? spec.center;
  const paint = keep(new Material3D({
    baseColor: look.paint,
    roughness: 0.72,
    metallic: 0.1
  }));
  const steel = keep(new Material3D({
    baseColor: 0x3a3d42,
    roughness: 0.4,
    metallic: 0.9
  }));
  const chrome = keep(new Material3D({
    baseColor: 0xd4d9df,
    roughness: 0.16,
    metallic: 1
  }));
  const white = keep(new Material3D({
    baseColor: look.missile,
    roughness: 0.6,
    metallic: 0
  }));
  const red = keep(new Material3D({
    baseColor: look.fin,
    roughness: 0.6,
    metallic: 0
  }));
  // Spun aluminum nose cones, dulled by handling.
  const aluminum = keep(new Material3D({
    baseColor: 0xa4a9ad,
    roughness: 0.4,
    metallic: 1
  }));
  const stripeTexture = stripes();
  keep(ownTexture(stripeTexture));
  const hazard = keep(new Material3D({
    baseColor: 0xffffff,
    baseColorTexture: stripeTexture,
    roughness: 0.55,
    metallic: 0
  }));
  const box = keep(new CubeGeometry({
    width: 1,
    height: 1,
    depth: 1
  }));
  const block = (parent, material, at, size) => {
    const mesh = new Mesh3D({
      geometry: box,
      material
    });
    mesh.position.set(...at);
    mesh.scale.set(...size);
    parent.addChild(mesh);
    return mesh;
  };
  // ---------------------------------------------------------------------
  // The pedestal and deck
  // ---------------------------------------------------------------------
  const base = new Container3D();
  base.position.set(cx, 0, cz);
  root.addChild(base);
  const pedestal = upright(new Mesh3D({
    geometry: keep(lathe([[0, 0], [0.011, 0], [0.011, 0.002], [0.006, 0.004], [0.0045, 0.008], [0.0045, deck - 0.006], [0.009, deck - 0.004], [0, deck - 0.004]], 24)),
    material: paint
  }));
  pedestal.position.z = -0.012;
  base.addChild(pedestal);
  // The mounting plate the pedestal stands on, screwed to the playfield.
  const plate = block(base, steel, [0, 0.001, -0.012], [0.03, 0.002, 0.022]);
  plate.castShadow = false;
  const screw = keep(new SphereGeometry({
    radius: 0.0016,
    widthSegments: 10,
    heightSegments: 6
  }));
  [[-0.012, -0.021], [0.012, -0.021], [-0.012, -0.003], [0.012, -0.003]].forEach(([sx, sz]) => {
    const head = new Mesh3D({
      geometry: screw,
      material: chrome
    });
    head.position.set(sx, 0.002, sz);
    head.scale.set(1, 0.45, 1);
    base.addChild(head);
  });
  base.addChild(upright(new Mesh3D({
    geometry: keep(lathe([[0, deck - 0.006], [0.026, deck - 0.006], [0.027, deck - 0.004], [0.027, deck - 0.001], [0.026, deck], [0, deck]], 40)),
    material: paint
  })));
  // ---------------------------------------------------------------------
  // The ammo tray (the lock) at the deck's front, and the hoist rods
  // ---------------------------------------------------------------------
  const trayZ = spec.center[1] - cz;
  const floor = spec.floor;
  block(base, steel, [0, floor - 0.001, trayZ], [0.064, 0.002, 0.024]);
  [-1, 1].forEach(side => block(base, paint, [side * 0.032, floor + 0.003, trayZ], [0.002, 0.008, 0.024]));
  block(base, paint, [0, floor + 0.003, trayZ - 0.012], [0.064, 0.008, 0.002]);
  const lip = block(base, hazard, [0, floor + 0.0025, trayZ + 0.0125], [0.066, 0.007, 0.0016]);
  lip.castShadow = false;
  // A lamp at each end of the lip for each ball loaded.
  const lampGeometry = keep(new SphereGeometry({
    radius: 0.0026,
    widthSegments: 12,
    heightSegments: 8
  }));
  const lamps = spec.slots.map((_, i) => {
    const material = keep(new FlatMaterial({
      baseColor: look.lampOff
    }));
    const mesh = new Mesh3D({
      geometry: lampGeometry,
      material,
      castShadow: false
    });
    mesh.position.set(i === 0 ? -0.029 : 0.029, floor + 0.008, trayZ + 0.0125);
    base.addChild(mesh);
    return material;
  });
  // Two guide rods the hoisted ball rises between, from above the scoop's
  // mouth up to the tray.
  const rod = keep(lathe([[0.0012, 0], [0.0012, 1]], 8));
  [-1, 1].forEach(side => {
    const mesh = upright(new Mesh3D({
      geometry: rod,
      material: chrome
    }));
    mesh.position.set(fx + side * (r + 0.003), 0.03, fz);
    mesh.scale.set(1, 1, floor + 0.01 - 0.03);
    root.addChild(mesh);
  });
  // ---------------------------------------------------------------------
  // The turret: a yoke on a bearing ring, an elevating cradle with two
  // missiles on rails, and a warning beacon
  // ---------------------------------------------------------------------
  const turretZ = -0.004;
  // The turret is built at model scale and drawn larger.
  const S = look.scale;
  const turret = new Container3D();
  turret.position.set(0, deck, turretZ);
  turret.scale.set(S, S, S);
  base.addChild(turret);
  turret.addChild(upright(new Mesh3D({
    geometry: keep(lathe([[0.016, 0], [0.017, 0.002], [0.015, 0.004], [0, 0.004]], 32)),
    material: steel
  })));
  [-1, 1].forEach(side => block(turret, paint, [side * 0.015, 0.011, 0], [0.003, 0.016, 0.016]));
  const pivotY = 0.014;
  const cradle = new Container3D();
  cradle.position.y = pivotY;
  turret.addChild(cradle);
  // The missiles lie along the cradle's +z, tails behind the pivot.
  const tail = -0.018;
  const length = 0.062;
  const body = keep(lathe([[0, 0], [0.0028, 0], [0.0042, 0.003], [0.0045, 0.006], [0.0045, length * 0.72]], 20));
  const nose = keep(lathe([[0.0045, length * 0.72], [0.004, length * 0.82], [0.0026, length * 0.92], [0, length]], 20));
  const finShape = [0.0008, 0.0075, 0.012];
  const missile = parent => {
    const holder = new Container3D();
    parent.addChild(holder);
    holder.addChild(new Mesh3D({
      geometry: body,
      material: white
    }));
    holder.addChild(new Mesh3D({
      geometry: nose,
      material: aluminum
    }));
    [0, 1, 2, 3].forEach(k => {
      const fin = new Container3D();
      fin.rotation.z = k * Math.PI / 2 + Math.PI / 4;
      holder.addChild(fin);
      block(fin, red, [0, 0.0065, 0.008], finShape);
    });
    return holder;
  };
  const racked = [-1, 1].map(side => {
    const rail = block(cradle, steel, [side * 0.0075, -0.0055, tail + length * 0.45], [0.0024, 0.002, length * 0.95]);
    rail.castShadow = false;
    const held = missile(cradle);
    held.position.set(side * 0.0075, 0, tail);
    return held;
  });
  block(cradle, paint, [0, -0.0075, 0], [0.028, 0.003, 0.012]);
  // The beacon: an amber dome on a short stalk at the deck's rear.
  const beaconMaterial = keep(new FlatMaterial({
    baseColor: look.lampOff
  }));
  const beacon = new Mesh3D({
    geometry: keep(new SphereGeometry({
      radius: 0.004,
      widthSegments: 14,
      heightSegments: 10
    })),
    material: beaconMaterial,
    castShadow: false
  });
  const flasher = config.lighting.flashers.furnace.at;
  beacon.position.set(flasher[0] - cx, deck + 0.012, flasher[1] - cz);
  beacon.scale.set(1, 1.3, 1);
  base.addChild(beacon);
  block(base, steel, [flasher[0] - cx, deck + 0.004, flasher[1] - cz], [0.003, 0.008, 0.003]);
  // ---------------------------------------------------------------------
  // Fire and smoke: additive flashes, and grey puffs that swell and fade
  // ---------------------------------------------------------------------
  const soft = glowTexture();
  keep(ownTexture(soft));
  const plane = keep(new PlaneGeometry({
    width: 1,
    height: 1
  }));
  const flat = material => {
    const mesh = new Mesh3D({
      geometry: plane,
      material,
      castShadow: false
    });
    mesh.rotation.x = -Math.PI / 2;
    root.addChild(mesh);
    return mesh;
  };
  const flare = color => {
    const material = keep(new FlatMaterial({
      baseColor: color,
      baseColorTexture: soft,
      alphaMode: "blend",
      alpha: 0
    }));
    material.state.blendMode = "add";
    material.state.depthMask = false;
    const mesh = flat(material);
    mesh.visible = false;
    return {
      material,
      mesh,
      at: -99,
      size: 0.035
    };
  };
  const blast = flare(0xffa040);
  const impact = flare(0xffd090);
  const puffs = Array.from({
    length: 64
  }, () => {
    const material = keep(new FlatMaterial({
      baseColor: 0xa7a39b,
      baseColorTexture: soft,
      alphaMode: "blend",
      alpha: 0
    }));
    material.state.depthMask = false;
    return {
      material,
      mesh: flat(material),
      born: -99,
      life: 1,
      size: 0.01,
      drift: [0, 0, 0]
    };
  });
  const clock = {
    now: 0,
    next: 0
  };
  const smoke = (at, size, life, drift = [0, 0, 0]) => {
    const puff = puffs[clock.next % puffs.length];
    clock.next += 1;
    puff.born = clock.now;
    puff.life = life;
    puff.size = size;
    puff.drift = drift;
    puff.mesh.position.set(...at);
  };
  // The missile in flight: a copy of a racked one.
  const flyer = new Container3D();
  root.addChild(flyer);
  const pitch = new Container3D();
  flyer.addChild(pitch);
  const flying = missile(pitch);
  pitch.scale.set(S, S, S);
  flying.position.z = -length * 0.5;
  flyer.visible = false;
  // Where the cradle points, and where its missiles' noses are, in table
  // coordinates, for a given turret yaw and elevation.
  const pivot = () => [cx, deck + pivotY * S, cz + turretZ];
  const ahead = (yaw, elevation) => [Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation)];
  const along = (from, dir, distance) => [from[0] + dir[0] * distance, from[1] + dir[1] * distance, from[2] + dir[2] * distance];
  const state = {
    last: 0,
    yaw: Math.PI,
    yawSpeed: 0,
    scanYaw: Math.PI,
    scanTilt: look.rest,
    nextScan: 0,
    trailAt: 0,
    elevation: look.rest,
    // A shot at the saucer: aiming until `launchAt`, then in flight.
    shot: null,
    reloadAt: [-1, -1],
    released: 0,
    blasting: -99
  };
  const firing = () => (sim.crucible?.pouring.length ?? 0) > 0 || (sim.crucible?.tilt ?? 0) > 0.02;
  return {
    fire: () => {
      if (state.shot !== null || firing()) return;
      const side = state.reloadAt[0] < state.last ? 0 : 1;
      if (state.reloadAt[side] > state.last) return;
      const to = aim.target();
      if (to === undefined) return;
      const [px, py, pz] = pivot();
      aim.sound("traverse", {
        x: px,
        y: py,
        z: pz
      });
      state.shot = {
        launchAt: state.last + 0.45,
        from: [0, 0, 0],
        to,
        peak: look.peak,
        flying: false,
        side
      };
    },
    sync: (time, hud) => {
      const dt = Math.min(0.1, Math.max(0, time - state.last));
      state.last = time;
      clock.now = time;
      const lock = sim.crucible;
      const busy = hud?.multiball === true || hud?.mode?.name === config.saucer.wizardName;
      const ease = (current, goal, rate) => current + (goal - current) * Math.min(1, dt * rate);
      // Where to point: at the saucer for a shot, up for a release, else a
      // slow scan of the sky behind the table.
      const shot = state.shot;
      // A motor-driven scan: it holds a bearing, then swings to a new one.
      if (time >= state.nextScan) {
        state.scanYaw = Math.PI + (Math.random() * 2 - 1) * look.scan;
        state.scanTilt = look.rest + Math.random() * 0.12;
        state.nextScan = time + (busy ? 0.7 + Math.random() : 2.5 + Math.random() * 3);
      }
      let yawGoal = state.scanYaw;
      let elevationGoal = state.scanTilt;
      if (shot !== null) {
        const p = pivot();
        const dx = shot.to[0] - p[0];
        const dz = shot.to[2] - p[2];
        yawGoal = Math.atan2(dx, dz);
        elevationGoal = Math.atan2(look.peak - p[1], Math.hypot(dx, dz) / 2);
      }
      if (firing()) {
        yawGoal = Math.PI;
        elevationGoal = look.raised;
      }
      // Turn the short way round.
      const turn = Math.atan2(Math.sin(yawGoal - state.yaw), Math.cos(yawGoal - state.yaw));
      // Driven through gears: it speeds up, coasts, and settles with a
      // touch of overshoot, rather than gliding.
      const stiff = shot !== null ? 70 : busy ? 40 : 16;
      state.yawSpeed += (turn * stiff - state.yawSpeed * 2 * Math.sqrt(stiff) * 0.75) * dt;
      state.yaw += state.yawSpeed * dt;
      state.elevation = ease(state.elevation, elevationGoal, 4);
      turret.rotation.y = state.yaw;
      cradle.rotation.x = -state.elevation;
      // A release takes the turret: a shot still aiming waits it out.
      if (shot !== null && !shot.flying && firing()) shot.launchAt = Math.max(shot.launchAt, time + 0.45);
      // The shot: launch when aimed, fly a lofted arc, burst on the saucer.
      // Fire once on target, or 0.6 s later if it never quite settles.
      const onTarget = Math.abs(turn) < 0.06;
      if (shot !== null && !shot.flying && time >= shot.launchAt && (onTarget || time >= shot.launchAt + 0.6)) {
        const dir = ahead(state.yaw, state.elevation);
        const p = pivot();
        const sideways = [Math.cos(state.yaw), 0, -Math.sin(state.yaw)];
        const offset = (shot.side === 0 ? -1 : 1) * 0.0075 * S;
        shot.from = along([p[0] + sideways[0] * offset, p[1], p[2] + sideways[2] * offset], dir, (tail + length) * S);
        shot.to = aim.target() ?? shot.to;
        shot.flying = true;
        shot.launchAt = time;
        state.trailAt = time;
        racked[shot.side].visible = false;
        aim.sound("launch", {
          x: shot.from[0],
          y: shot.from[1],
          z: shot.from[2]
        });
        state.reloadAt[shot.side] = time + look.reload;
        blast.at = time;
        blast.mesh.position.set(...along(shot.from, dir, -length * 1.1 * S));
        for (let k = 0; k < 5; k += 1) smoke(along(shot.from, dir, -length * S - k * 0.006), 0.012 + k * 0.003, 1.1, [(Math.random() - 0.5) * 0.02, 0.01, (Math.random() - 0.5) * 0.02]);
      }
      if (shot !== null && shot.flying) {
        const t = Math.min(1, (time - shot.launchAt) / look.flight);
        const {
          from,
          to
        } = shot;
        const control = [(from[0] + to[0]) / 2, shot.peak + 0.01, (from[2] + to[2]) / 2];
        const at = u => [0, 1, 2].map(k => (1 - u) * (1 - u) * from[k] + 2 * (1 - u) * u * control[k] + u * u * to[k]);
        const now = at(t);
        const next = at(Math.min(1, t + 0.02));
        flyer.visible = t < 1;
        flyer.position.set(...now);
        flyer.rotation.y = Math.atan2(next[0] - now[0], next[2] - now[2]);
        pitch.rotation.x = -Math.atan2(next[1] - now[1], Math.hypot(next[0] - now[0], next[2] - now[2]));
        // The trail: one puff every 1/60 s of flight, whatever the frame rate.
        while (t < 1 && state.trailAt <= time) {
          smoke(now, 0.013, 1.3, [0, 0.004, 0]);
          state.trailAt += 1 / 60;
        }
        if (t >= 1) {
          impact.at = time;
          impact.mesh.position.set(to[0], to[1] + 0.004, to[2]);
          for (let k = 0; k < 6; k += 1) smoke([to[0] + (Math.random() - 0.5) * 0.02, to[1], to[2] + (Math.random() - 0.5) * 0.02], 0.016, 1.4, [(Math.random() - 0.5) * 0.03, 0.012, (Math.random() - 0.5) * 0.03]);
          aim.sound("explode", {
            x: to[0],
            y: to[1],
            z: to[2]
          });
          aim.struck();
          state.shot = null;
        }
      }
      racked.forEach((held, i) => {
        if (!held.visible && time >= state.reloadAt[i]) held.visible = true;
      });
      // The lock firing its balls back into play: a blast and smoke at the
      // tray for each ball that leaves.
      const released = lock?.pouring.length ?? 0;
      if (released > state.released) {
        const ball = lock?.pouring[lock.pouring.length - 1];
        const p = ball?.body.translation();
        if (p !== undefined) {
          aim.sound("salvo", {
            x: p.x,
            y: p.y,
            z: p.z
          });
          blast.at = time;
          blast.mesh.position.set(p.x, p.y, p.z);
          for (let k = 0; k < 4; k += 1) smoke([p.x, p.y, p.z + k * 0.006], 0.014, 1.2, [(Math.random() - 0.5) * 0.02, 0.01, 0.01]);
        }
      }
      state.released = released;
      // Flashes and smoke.
      [blast, impact].forEach(f => {
        const age = time - f.at;
        const level = age >= 0 && age < 0.35 ? 1 - age / 0.35 : 0;
        f.material.alpha = level * 0.38;
        // Hidden while dark, so idle flashes cost no draw.
        f.mesh.visible = level > 0;
        const size = f.size * (1 + age * 2);
        f.mesh.scale.set(size, size, 1);
      });
      puffs.forEach(puff => {
        const age = time - puff.born;
        if (age < 0 || age > puff.life) {
          puff.material.alpha = 0;
          puff.mesh.visible = false;
          return;
        }
        puff.mesh.visible = true;
        const u = age / puff.life;
        puff.material.alpha = 0.5 * (1 - u) * Math.min(1, u * 8);
        const size = puff.size * (1 + u * 2.5);
        puff.mesh.scale.set(size, size, 1);
        puff.mesh.position.x += puff.drift[0] * dt;
        puff.mesh.position.y += puff.drift[1] * dt;
        puff.mesh.position.z += puff.drift[2] * dt;
      });
      // Lamps: one per ball loaded; the beacon turns (a sweeping bright
      // spot), faster when firing or busy.
      const loaded = (lock?.parked.length ?? 0) + (lock?.incoming.length ?? 0);
      lamps.forEach((material, i) => {
        material.baseColor = i < loaded ? mix(look.lampOff, look.lampOn, 0.8 + 0.2 * Math.sin(time * 8)) : look.lampOff;
      });
      const sweep = (Math.sin(time * (firing() || shot !== null ? 14 : busy ? 7 : 2.5)) + 1) / 2;
      beaconMaterial.baseColor = mix(look.lampOff, look.lampOn, sweep ** 3);
    },
    destroy: () => owned.forEach(item => item.destroy())
  };
};