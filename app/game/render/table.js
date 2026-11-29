/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: draws the simulated table: playfield, walls, flippers and
// balls, and copies interpolated poses from the simulation every frame.
import { Container3D, CubeGeometry, CylinderGeometry, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, SphereGeometry } from "@pixi/3d";
import { Texture } from "pixi.js";
import { config } from "../../config.js";
import { tokens } from "../../tokens.js";
import { convexHull } from "../../lib/geometry.js";
import { lerp } from "../../lib/utils.js";
import { flipperOutline } from "../entities/flipper.js";
import { segmentsOf } from "../entities/walls.js";
import { createApron } from "./apron.js";
import { createFlyingSaucer } from "./flyingSaucer.js";
import { createLauncher } from "./launcher.js";
import { createToys } from "./toys.js";
import { createBackbox } from "./backbox.js";
import { createLampShow } from "./lampShow.js";
import { lampOverride } from "./lampState.js";
import { drawPlayfield } from "./playfieldArt.js";
import { createLighting } from "./lighting.js";
import { createDevicesView } from "./devices.js";
import { createMechanismsView } from "./mechanisms.js";
import { createLampsView } from "./lamps.js";
import { extrude } from "./geometry.js";
import { lathe, tube } from "./shapes.js";
export const createTableView = (root, sim, lampState, hudState = () => null, rules = null, display = null,
// Plays one of the launcher's sounds where it happens.
sound = () => undefined) => {
  const {
    table
  } = sim;
  const materials = Object.fromEntries(Object.keys(tokens.materials).map(name => [name, new Material3D({
    ...tokens.materials[name]
  })]));
  const finishOf = {
    wood: "wood",
    steel: "steel",
    rubber: "rubber",
    plastic: "flipperBody"
  };
  const cabinet = table.walls.find(wall => wall.id === "cabinet") ?? table.walls[0];
  const made = [];
  const own = item => {
    made.push(item);
    return item;
  };
  // The cabinet is rectangular: the playfield fills it to the corners, and
  // the arch is a steel guide on the playfield inside it.
  // Inner faces of the cabinet's side and back walls.
  const inner = {
    x: table.width / 2,
    back: -table.length / 2
  };
  const rectangle = [[-inner.x - cabinet.thickness, inner.back - cabinet.thickness], [inner.x + cabinet.thickness, inner.back - cabinet.thickness], [inner.x + cabinet.thickness, table.length / 2 + cabinet.thickness], [-inner.x - cabinet.thickness, table.length / 2 + cabinet.thickness]];
  const playfield = new Mesh3D({
    geometry: own(extrude(rectangle, -0.012, 0)),
    material: materials.playfield,
    castShadow: false
  });
  root.addChild(playfield);
  // The printed art, a sheet just above the playfield under the same clear
  // coat; drawn once the display font has loaded.
  const art = {
    alive: true,
    texture: null,
    extra: []
  };
  drawPlayfield(table).then(texture => {
    if (!art.alive) {
      texture.destroy(true);
      return;
    }
    art.texture = texture;
    const sheet = new Mesh3D({
      geometry: own(new PlaneGeometry({
        width: table.width,
        height: table.length,
        flipV: true
      })),
      material: own(new Material3D({
        ...tokens.materials.playfield,
        baseColor: tokens.artTint,
        baseColorTexture: texture,
        alphaMode: "mask",
        alphaCutoff: 0.5
      })),
      castShadow: false
    });
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(0, 0.00005, 0);
    root.addChild(sheet);
  }).catch(() => undefined);
  const {
    depth: bodyDepth,
    wall: bodyWall,
    barRadius
  } = config.cabinet;
  const outline = rectangle;
  const grow = (points, by) => {
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cz = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    return points.map(([x, z]) => {
      const len = Math.hypot(x - cx, z - cz) || 1;
      return [x + (x - cx) / len * by, z + (z - cz) / len * by];
    });
  };
  root.addChild(new Mesh3D({
    geometry: own(extrude(grow(outline, bodyWall), -bodyDepth, -0.012)),
    material: materials.wood,
    castShadow: false
  }));
  const front = table.length / 2 + cabinet.thickness;
  const box = own(new CubeGeometry({
    width: 1,
    height: 1,
    depth: 1
  }));
  // ---------------------------------------------------------------------------
  // Under the playfield: coin door, legs and the floor
  // ---------------------------------------------------------------------------
  const body = config.cabinet;
  const pitch = table.pitchDegrees * Math.PI / 180;
  // Root (tilted) to world: rotation about x by the pitch.
  const toWorld = (y, z) => [y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)];
  const world = new Container3D();
  root.parent?.addChild(world);
  own({
    destroy: () => world.destroy({
      children: true
    })
  });
  const legSteel = own(new Material3D({
    baseColor: 0xc8cdd4,
    roughness: 0.18,
    metallic: 1
  }));
  const black = own(new Material3D({
    baseColor: 0x0d0d0f,
    roughness: 0.5,
    metallic: 0.2
  }));
  const halfW = inner.x + cabinet.thickness;
  const backZ = inner.back - cabinet.thickness;
  const bottom = -body.depth;
  const [frontY, frontZ] = toWorld(bottom, front);
  const [backY, backZw] = toWorld(bottom, backZ);
  const floorY = frontY - body.frontLeg;
  [[frontY, frontZ - 0.03], [backY, backZw + 0.03]].forEach(([topY, z]) => [-1, 1].forEach(side => {
    const x = side * (halfW - 0.028);
    const length = topY - floorY - 0.02;
    // The leg: square steel tube, a bolted bracket at the top, a
    // leveler foot at the bottom.
    const leg = new Mesh3D({
      geometry: box,
      material: legSteel
    });
    leg.scale.set(0.042, length, 0.042);
    leg.position.set(x, floorY + 0.02 + length / 2, z);
    world.addChild(leg);
    const bracket = new Mesh3D({
      geometry: box,
      material: legSteel
    });
    bracket.scale.set(0.064, 0.05, 0.064);
    bracket.position.set(x, topY - 0.025, z);
    world.addChild(bracket);
    [-1, 1].forEach(k => {
      const bolt = new Mesh3D({
        geometry: box,
        material: black,
        castShadow: false
      });
      bolt.scale.set(0.008, 0.008, 0.004);
      bolt.position.set(x + k * 0.018, topY - 0.025, z + side * 0 + 0.033);
      world.addChild(bolt);
    });
    const foot = new Mesh3D({
      geometry: box,
      material: black
    });
    foot.scale.set(0.05, 0.02, 0.05);
    foot.position.set(x, floorY + 0.01, z);
    world.addChild(foot);
  }));
  // A soft shadow on the floor under the cabinet (the floor itself is the
  // page's own dark background).
  const shade = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    if (g !== null) {
      const ramp = g.createRadialGradient(32, 32, 4, 32, 32, 32);
      ramp.addColorStop(0, "rgba(0,0,0,0.85)");
      ramp.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = ramp;
      g.fillRect(0, 0, 64, 64);
    }
    return own(Texture.from(canvas));
  })();
  const underShadow = new Mesh3D({
    geometry: own(new PlaneGeometry({
      width: 1,
      height: 1
    })),
    material: own(new FlatMaterial({
      baseColor: 0x000000,
      baseColorTexture: shade,
      alphaMode: "blend"
    })),
    castShadow: false
  });
  underShadow.rotation.x = -Math.PI / 2;
  underShadow.scale.set(halfW * 3, frontZ - backZw + 0.4, 1);
  underShadow.position.set(0, floorY + 0.001, (frontZ + backZw) / 2);
  world.addChild(underShadow);
  // The coin door on the cabinet front: a black panel in a chrome frame,
  // two coin slots with lit red price buttons.
  const doorW = 0.3;
  const doorH = 0.22;
  const doorY = -0.06 - doorH / 2;
  const plateZ = front + 0.002;
  const doorPart = (material, [x, y, z], [w, h, d]) => {
    const mesh = new Mesh3D({
      geometry: box,
      material,
      castShadow: false
    });
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    root.addChild(mesh);
  };
  doorPart(legSteel, [0, doorY, plateZ], [doorW + 0.02, doorH + 0.02, 0.004]);
  doorPart(black, [0, doorY, plateZ + 0.003], [doorW, doorH, 0.004]);
  const priceLit = own(new Material3D({
    baseColor: 0x7a0a0a,
    roughness: 0.2,
    metallic: 0,
    emissive: {
      color: 0xff3020,
      strength: 1.6
    }
  }));
  [-1, 1].forEach(side => {
    const x = side * 0.065;
    doorPart(legSteel, [x, doorY + 0.04, plateZ + 0.006], [0.05, 0.07, 0.004]);
    doorPart(black, [x, doorY + 0.05, plateZ + 0.009], [0.004, 0.026, 0.002]);
    doorPart(priceLit, [x, doorY + 0.017, plateZ + 0.009], [0.03, 0.014, 0.003]);
  });
  doorPart(legSteel, [0, doorY - 0.07, plateZ + 0.006], [0.16, 0.03, 0.004]);
  // Satin steel: the lockbar, guides and the arch; polished, not mirror bright.
  const satin = own(new Material3D({
    baseColor: 0xb0b6be,
    roughness: 0.26,
    metallic: 1
  }));
  // The side rails: dark gunmetal, as on powder-coated modern cabinets, so
  // the frame stays quiet and the eye stays on the playfield.
  const railFinish = own(new Material3D({
    ...tokens.sideRail
  }));
  // The lockbar: a satin steel extrusion with a flat top, a rounded nose
  // toward the player and black end caps, locked over the front of the
  // cabinet as on a real machine.
  const barLength = table.width + cabinet.thickness * 2 + 0.01;
  const nose = 0.01;
  // Cross-section: (height, depth toward the player), extruded along x.
  const section = [[-0.01, -0.014], [-0.01, 0.004], ...Array.from({
    length: 9
  }, (_, k) => {
    const a = -Math.PI / 2 + k / 8 * Math.PI;
    return [-0.01 + nose * (1 + Math.sin(a)) - nose, 0.004 + Math.cos(a) * nose];
  }), [0.01, -0.014]];
  const barShape = own(extrude(section, -barLength / 2, barLength / 2));
  const bar = new Mesh3D({
    geometry: barShape,
    material: satin,
    castShadow: false
  });
  // extrude() runs along y; turn it to run along x.
  bar.rotation.z = -Math.PI / 2;
  bar.position.set(0, cabinet.height + 0.002, front + 0.004);
  root.addChild(bar);
  const capBlack = own(new Material3D({
    baseColor: 0x0e0e10,
    roughness: 0.4,
    metallic: 0
  }));
  [-1, 1].forEach(side => {
    const end = new Mesh3D({
      geometry: box,
      material: capBlack,
      castShadow: false
    });
    end.scale.set(0.008, 0.026, 0.038);
    end.position.set(side * (barLength / 2 + 0.004), cabinet.height + 0.004, front - 0.013);
    root.addChild(end);
  });
  // Inner cabinet walls are painted black; the arch, where the cabinet wall
  // bends over the top of the playfield, is a short steel guide.
  const paint = own(new Material3D({
    ...tokens.cabinetPaint
  }));
  const brushed = own(new Material3D({
    ...tokens.rampMetal.sheet
  }));
  const mirror = own(new Material3D({
    ...tokens.mirrorBlade.finish
  }));
  const archFrom = table.length / 2 - table.width / 2 - 0.002;
  table.walls.flatMap(segmentsOf).forEach(({
    center,
    length,
    angle,
    wall
  }) => {
    const cabinetWall = wall.id === "cabinet";
    const arch = cabinetWall && center[1] < -archFrom;
    const height = arch ? tokens.archGuide.height : wall.height;
    const thickness = arch ? tokens.archGuide.thickness : wall.thickness;
    const guide = !cabinetWall && wall.material === "steel";
    const mesh = new Mesh3D({
      geometry: box,
      material: arch ? satin : cabinetWall ? paint : guide ? satin : materials[finishOf[wall.material]]
    });
    mesh.castShadow = !cabinetWall;
    mesh.scale.set(length + thickness, height, thickness);
    mesh.position.set(center[0], height / 2, center[1]);
    mesh.rotation.y = angle;
    root.addChild(mesh);
  });
  // Steel guides are brushed sheet with the top edge rolled into a polished
  // bead, as real lane guides are formed.
  table.walls.filter(wall => wall.id !== "cabinet" && wall.material === "steel").forEach(wall => root.addChild(new Mesh3D({
    geometry: own(tube(wall.points.map(([x, z]) => [x, wall.height, z]), wall.thickness * 0.62, 8)),
    material: materials.steel,
    castShadow: false
  })));
  // The side walls carry on up to the back, the back wall closes the box,
  // and mirror blades run along the tops of the side walls.
  const wallHeight = cabinet.height;
  const upper = table.length / 2 - table.width / 2;
  [-1, 1].forEach(side => {
    const mesh = new Mesh3D({
      geometry: box,
      material: paint,
      castShadow: false
    });
    mesh.scale.set(cabinet.thickness, wallHeight, upper + cabinet.thickness);
    mesh.position.set(side * (inner.x + cabinet.thickness / 2), wallHeight / 2, inner.back + upper / 2);
    root.addChild(mesh);
    const blade = new Mesh3D({
      geometry: box,
      material: mirror,
      castShadow: false
    });
    const bladeLength = table.length + cabinet.thickness;
    blade.scale.set(0.0012, tokens.mirrorBlade.height, bladeLength);
    blade.position.set(side * (inner.x - 0.0006), wallHeight - tokens.mirrorBlade.height / 2, inner.back + bladeLength / 2);
    root.addChild(blade);
  });
  // Side rails: gunmetal caps along the top of each side wall, from
  // the backbox to the lockbar, with a rounded outer edge.
  [-1, 1].forEach(side => {
    const x = side * (inner.x + cabinet.thickness / 2);
    const z0 = inner.back - cabinet.thickness;
    const z1 = table.length / 2 + cabinet.thickness;
    const cap = new Mesh3D({
      geometry: box,
      material: railFinish,
      castShadow: false
    });
    cap.scale.set(cabinet.thickness + 0.006, 0.004, z1 - z0);
    cap.position.set(x, wallHeight + 0.002, (z0 + z1) / 2);
    root.addChild(cap);
    root.addChild(new Mesh3D({
      geometry: own(tube([[x + side * (cabinet.thickness / 2 + 0.003), wallHeight, z0], [x + side * (cabinet.thickness / 2 + 0.003), wallHeight, z1]], 0.004, 12)),
      material: railFinish,
      castShadow: false
    }));
    // A black end cap at the front.
    const endCap = new Mesh3D({
      geometry: box,
      material: capBlack,
      castShadow: false
    });
    endCap.scale.set(cabinet.thickness + 0.012, 0.012, 0.012);
    endCap.position.set(x + side * 0.003, wallHeight + 0.002, z1 - 0.004);
    root.addChild(endCap);
  });
  const backWall = new Mesh3D({
    geometry: box,
    material: paint,
    castShadow: false
  });
  backWall.scale.set(inner.x * 2 + cabinet.thickness * 2, wallHeight, cabinet.thickness);
  backWall.position.set(0, wallHeight / 2, inner.back - cabinet.thickness / 2);
  root.addChild(backWall);
  const flippers = sim.flippers.map(flipper => {
    const direction = flipper.spec.side === "left" ? 1 : -1;
    const holder = new Container3D();
    holder.position.set(flipper.spec.pivot[0], 0, flipper.spec.pivot[1]);
    const h = config.flipper.height;
    // A molded bat: the body, and a softened top edge stepped in above it.
    holder.addChild(new Mesh3D({
      geometry: own(extrude(flipperOutline(direction, -0.0015), 0, h)),
      material: materials.flipperBody
    }));
    holder.addChild(new Mesh3D({
      geometry: own(extrude(flipperOutline(direction, -0.0028), h, h + 0.0011)),
      material: materials.flipperBody
    }));
    holder.addChild(new Mesh3D({
      geometry: own(extrude(flipperOutline(direction, 0), h * 0.3, h * 0.7)),
      material: materials.flipperRubber
    }));
    root.addChild(holder);
    return {
      flipper,
      holder
    };
  });
  const sphere = new SphereGeometry({
    radius: config.ball.radius,
    widthSegments: 32,
    heightSegments: 20
  });
  const balls = new Map();
  const devices = createDevicesView(root, sim, materials);
  const mechanisms = createMechanismsView(root, sim, materials);
  const lamps = createLampsView(root, sim.table.lamps);
  const lighting = createLighting(root, sim);
  const toys = createToys(root, table);
  const saucers = config.saucer.at.map((at, i) => createFlyingSaucer(root, at, i * 1.7));
  // The launcher's jackpot shots take the saucers in turn.
  const aimAt = {
    next: 0
  };
  const launcher = createLauncher(root, sim, {
    // No saucer, no shot: the launcher stays as the lock.
    target: () => saucers[aimAt.next % saucers.length]?.target(),
    struck: () => {
      saucers[aimAt.next % saucers.length]?.struck();
      aimAt.next += 1;
    },
    sound
  });
  const shooterWall = table.walls.find(w => w.id === "shooter-lane")?.points[0]?.[0] ?? table.width / 2;
  const backbox = display === null ? null : createBackbox(root, -table.length / 2 - cabinet.thickness, table.width + cabinet.thickness * 2, table.pitchDegrees, display);
  const apron = rules === null ? null : createApron(root, rules, shooterWall, table.length / 2);
  const show = createLampShow(sim.table.lamps, sim.table.length);
  const sync = alpha => {
    devices.sync(alpha);
    mechanisms.sync();
    // The rules' HUD, read once a frame and shared.
    const hud = hudState();
    const rules = show.apply(lampState(), sim.time);
    const lit = lampOverride.state ?? (hud?.phase === "plunger" ? show.attract(rules, sim.time) : rules);
    lamps.sync(sim.time, lit);
    backbox?.sync(performance.now());
    lighting.sync(sim.time, lit, hud);
    toys.sync(sim.time, hud);
    saucers.forEach(s => s.sync(sim.time, hud));
    launcher?.sync(sim.time, hud);
    flippers.forEach(({
      flipper,
      holder
    }) => {
      holder.rotation.y = flipper.bodyYaw(lerp(flipper.previousAngle, flipper.angle, alpha));
    });
    const live = new Set(sim.balls.map(b => b.handle));
    [...balls.keys()].filter(handle => !live.has(handle)).forEach(handle => {
      balls.get(handle)?.destroy();
      balls.delete(handle);
    });
    sim.balls.forEach(ball => {
      const mesh = balls.get(ball.handle) ?? (() => {
        const created = new Mesh3D({
          geometry: sphere,
          material: materials.ball
        });
        root.addChild(created);
        balls.set(ball.handle, created);
        return created;
      })();
      const now = ball.body.translation();
      const turn = ball.body.rotation();
      mesh.position.set(lerp(ball.previous.x, now.x, alpha), lerp(ball.previous.y, now.y, alpha), lerp(ball.previous.z, now.z, alpha));
      mesh.quaternion.set(turn.x, turn.y, turn.z, turn.w);
    });
  };
  return {
    sync,
    flash: key => {
      lighting.flash(key);
      toys.flash(key);
      saucers.forEach(s => s.flash(key));
      if (key === "jackpot" || key === "superJackpot") launcher?.fire();
      show.play(key, sim.time);
    },
    hit: (kind, id, at) => {
      lighting.hit(kind, id, at);
      saucers.forEach(s => s.hit(kind));
    },
    destroy: () => {
      art.alive = false;
      art.texture?.destroy(true);
      art.extra.forEach(t => t.destroy(true));
      lighting.destroy();
      apron?.destroy();
      toys.destroy();
      saucers.forEach(s => s.destroy());
      launcher?.destroy();
      backbox?.destroy();
      root.removeChildren().forEach(child => child.destroy());
      devices.destroy();
      mechanisms.destroy();
      lamps.destroy();
      made.forEach(item => item.destroy());
      sphere.destroy();
      Object.values(materials).forEach(material => material.destroy());
    }
  };
};