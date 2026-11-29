/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: draws the table's devices (posts, slingshots, bumpers, switches,
// targets, spinner, gate, saucer, kickback, ramps) and animates them from simulation state.
import { Container3D, CubeGeometry, CylinderGeometry, Material3D, Mesh3D, PlaneGeometry, TorusGeometry } from "@pixi/3d";
import { config } from "../../config.js";
import { circlePoints, convexHull } from "../../lib/geometry.js";
import { tokens } from "../../tokens.js";
import { slingFace } from "../entities/kickers.js";
import { plasticOf, rampEnds, rampFloor, rampRims, rampSkirts, rampWalls, wireHoops, wireOf, wireRails } from "../entities/ramp.js";
import { facingYaw } from "../entities/targets.js";
import { CanvasSource, ImageSource, Texture } from "pixi.js";
import { extrude, printedSheet } from "./geometry.js";
import { ownTexture } from "./lighting.js";
import { coil, lathe, tube } from "./shapes.js";
import { surfaceGeometry } from "./surface.js";
export const createDevicesView = (root, sim, materials) => {
  const {
    table
  } = sim;
  const {
    devices
  } = config;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  const place = (mesh, x, y, z, parent = root) => {
    mesh.position.set(x, y, z);
    parent.addChild(mesh);
    return mesh;
  };
  // -------------------------------------------------------------------------
  // Shared geometry
  // -------------------------------------------------------------------------
  const box = keep(new CubeGeometry({
    width: 1,
    height: 1,
    depth: 1
  }));
  // A wire rollover switch: a thin steel wire arching up out of a slot.
  const rollR = devices.rollover.radius;
  const rolloverWire = keep(tube(Array.from({
    length: 13
  }, (_, i) => {
    const a = Math.PI * (i / 12);
    return [0, Math.sin(a) * tokens.rollover.rise, -Math.cos(a) * rollR];
  }), tokens.rollover.wire, 6));
  const slotMaterial = keep(new Material3D({
    baseColor: 0x050505,
    roughness: 0.9,
    metallic: 0
  }));
  // -------------------------------------------------------------------------
  // Posts, rollovers, kickbacks
  // -------------------------------------------------------------------------
  // Star posts: fluted colored plastic, a white rubber ring at ball height,
  // a chrome screw on top. The ring's outer edge is where the ball bounces.
  const postLook = tokens.posts;
  const r0 = devices.post.radius;
  const fluted = Array.from({
    length: 16
  }, (_, i) => {
    const a = i / 16 * Math.PI * 2;
    const r = r0 * (i % 2 === 0 ? postLook.star.outer : postLook.star.inner);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const starGeometry = keep(extrude(fluted, 0, devices.post.height));
  const postPlastic = keep(new Material3D({
    baseColor: postLook.color,
    roughness: 0.2,
    metallic: 0,
    alphaMode: "blend",
    alpha: postLook.alpha
  }));
  const ringTube = r0 * postLook.ring.tube;
  const rubberRing = keep(new TorusGeometry({
    radius: r0 - ringTube,
    tube: ringTube,
    radialSegments: 8,
    tubularSegments: 24
  }));
  const screw = keep(new CylinderGeometry({
    radiusTop: r0 * postLook.screw.radius,
    radiusBottom: r0 * postLook.screw.radius,
    height: postLook.screw.height,
    radialSegments: 16
  }));
  const starPost = (x, z, ringed = true) => {
    place(new Mesh3D({
      geometry: starGeometry,
      material: postPlastic
    }), x, 0, z);
    place(new Mesh3D({
      geometry: screw,
      material: materials.steel,
      castShadow: false
    }), x, devices.post.height + postLook.screw.height / 2 + 0.0006, z);
    if (!ringed) return;
    const band = place(new Mesh3D({
      geometry: rubberRing,
      material: materials.rubber
    }), x, postLook.ring.height, z);
    band.rotation.x = Math.PI / 2;
  };
  table.posts.forEach(p => starPost(p.center[0], p.center[1]));
  table.rollovers.forEach(r => {
    const slot = place(new Mesh3D({
      geometry: box,
      material: slotMaterial,
      castShadow: false
    }), r.center[0], 0.0002, r.center[1]);
    slot.scale.set(tokens.rollover.slot, 0.0004, rollR * 2.3);
    place(new Mesh3D({
      geometry: rolloverWire,
      material: materials.steel
    }), r.center[0], 0, r.center[1]);
  });
  table.kickbacks.forEach(k => {
    const nub = place(new Mesh3D({
      geometry: box,
      material: materials.steel
    }), k.center[0], 0.006, k.center[1] + 0.02);
    nub.scale.set(0.012, 0.012, 0.01);
  });
  // -------------------------------------------------------------------------
  // Slingshots
  // -------------------------------------------------------------------------
  const slings = table.slingshots.map(sling => {
    const outline = convexHull(sling.corners.flatMap(([x, z]) => circlePoints(x, z, devices.post.radius, 12)));
    // A post at each corner holding the plastic up, a white rubber band
    // stretched around them at ball height, and the kicker's face of it.
    sling.corners.forEach(([x, z]) => starPost(x, z, false));
    const bandHeight = tokens.posts.ring.height;
    const loop = [...outline, outline[0]].map(([x, z]) => [x, bandHeight, z]);
    root.addChild(new Mesh3D({
      geometry: keep(tube(loop, tokens.posts.band, 6)),
      material: materials.rubber
    }));
    const face = slingFace(sling);
    const rubber = place(new Mesh3D({
      geometry: box,
      material: materials.rubber
    }), (face.a[0] + face.c[0]) / 2, bandHeight, (face.a[1] + face.c[1]) / 2);
    rubber.scale.set(face.length, tokens.posts.band * 2.4, tokens.posts.band * 2.4);
    rubber.rotation.y = face.angle;
    const kicker = sim.kickers.find(k => k.part.id === sling.id);
    const rest = {
      x: rubber.position.x,
      z: rubber.position.z
    };
    return {
      rubber,
      face,
      kicker,
      rest,
      outline,
      sling
    };
  });
  // The plastics on top: a triangle of translucent colored acrylic with a
  // polished bevel along its edges, lit from the bulbs underneath and flaring
  // when the sling kicks.
  const plastics = {
    alive: true
  };
  owned.push({
    destroy: () => plastics.alive = false
  });
  const plasticGlow = [];
  slings.forEach(({
    outline,
    sling,
    kicker
  }) => {
    void Promise.resolve().then(() => {
      if (!plastics.alive) return;
      const xs = outline.map(p => p[0]);
      const zs = outline.map(p => p[1]);
      const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
      const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
      const width = 512;
      const height = Math.round(width * (z1 - z0) / (x1 - x0));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const g = canvas.getContext("2d");
      if (g === null) return;
      const u = x => (x - x0) / (x1 - x0) * width;
      const v = z => (z - z0) / (z1 - z0) * height;
      const path = () => {
        g.beginPath();
        outline.forEach(([x, z], k) => k === 0 ? g.moveTo(u(x), v(z)) : g.lineTo(u(x), v(z)));
        g.closePath();
      };
      // Acrylic: the color deepening toward the edges, and a polished
      // bevel catching light around the rim.
      path();
      const body = g.createRadialGradient(width * 0.45, height * 0.55, 0, width * 0.45, height * 0.55, width);
      const tint = tokens.slingPlastic.tint;
      body.addColorStop(0, tint[0]);
      body.addColorStop(1, tint[1]);
      g.fillStyle = body;
      g.fill();
      path();
      g.lineJoin = "round";
      g.lineWidth = width * 0.05;
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.stroke();
      path();
      g.lineWidth = width * 0.016;
      g.strokeStyle = "rgba(255,255,255,0.9)";
      g.stroke();
      // The screen print, 1950s atomic-age: a cream pinstripe inset from
      // the edge, and starbursts scattered over the middle.
      const cx = outline.reduce((a, p) => a + u(p[0]), 0) / outline.length;
      const cy = outline.reduce((a, p) => a + v(p[1]), 0) / outline.length;
      g.beginPath();
      outline.forEach(([x, z], k) => {
        const px = cx + (u(x) - cx) * 0.72;
        const py = cy + (v(z) - cy) * 0.72;
        if (k === 0) g.moveTo(px, py);else g.lineTo(px, py);
      });
      g.closePath();
      g.lineWidth = width * 0.012;
      g.strokeStyle = "rgba(243,230,200,0.9)";
      g.stroke();
      const burst = (x, y, r) => {
        g.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const a = k / 8 * Math.PI * 2 - Math.PI / 2;
          const rr = k % 2 === 0 ? r : r * 0.22;
          const px = x + Math.cos(a) * rr;
          const py = y + Math.sin(a) * rr;
          if (k === 0) g.moveTo(px, py);else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = "rgba(246,236,210,0.95)";
        g.fill();
      };
      // Mirrored for the right sling, so the print faces the same way
      // on both.
      const side = sling.id.includes("right") ? -1 : 1;
      burst(cx + side * width * 0.02, cy - height * 0.06, width * 0.1);
      burst(cx - side * width * 0.08, cy + height * 0.12, width * 0.055);
      burst(cx + side * width * 0.1, cy + height * 0.16, width * 0.035);
      const texture = new Texture({
        source: new CanvasSource({
          resource: canvas,
          autoGenerateMipmaps: true,
          scaleMode: "linear",
          maxAnisotropy: 8
        })
      });
      keep(ownTexture(texture));
      const material = keep(new Material3D({
        roughness: tokens.slingPlastic.roughness,
        metallic: 0,
        baseColor: 0xffffff,
        baseColorTexture: texture,
        emissive: {
          texture,
          strength: tokens.slingPlastic.glow
        }
      }));
      root.addChild(new Mesh3D({
        geometry: keep(printedSheet(outline, devices.sling.height + 0.0004)),
        material,
        castShadow: false
      }));
      plasticGlow.push({
        material,
        kicker
      });
    }).catch(() => undefined);
  });
  // -------------------------------------------------------------------------
  // Pop bumpers
  // -------------------------------------------------------------------------
  // Built like a real pop bumper, in atomic-age dress: a black star skirt
  // flat on the playfield, a body of uranium glass glowing green from the
  // bulb inside, the chrome ring that snaps down when it fires, and a
  // warning-yellow cap printed with the radiation symbol.
  const {
    radius,
    height
  } = devices.bumper;
  const cap3d = tokens.bumperCap;
  const star = Array.from({
    length: 20
  }, (_, i) => {
    const a = i / 20 * Math.PI * 2;
    const r = radius * (i % 2 === 0 ? cap3d.skirt.outer : cap3d.skirt.inner);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const skirtGeometry = keep(extrude(star, 0, cap3d.skirt.thickness));
  const skirtMaterial = keep(new Material3D({
    baseColor: cap3d.skirt.color,
    roughness: 0.3,
    metallic: 0
  }));
  // Turned profiles (radius, height), stood upright: lathe() turns about z.
  const upright = mesh => {
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const bodyTop = height * cap3d.body.height;
  const capH = height * cap3d.cap.height;
  const R = radius * cap3d.cap.radius;
  const rb = radius * cap3d.body.radius;
  // The body: a slightly tapered column of uranium glass.
  const body = keep(lathe([[0, 0], [rb * 1.04, 0], [rb, bodyTop], [0, bodyTop]], 40));
  // The ring: a flat chrome flange with rolled edges around the body.
  const ri = radius * cap3d.ring.inner;
  const ro = radius * cap3d.ring.outer;
  const rt = cap3d.ring.thickness;
  const ringGeometry = keep(lathe([[ri, 0], [ro - rt * 0.5, 0], [ro, rt * 0.5], [ro - rt * 0.5, rt], [ri, rt], [ri, 0]], 48));
  // The cap: a molded dome with a rounded shoulder and a flat printed top.
  const cap = keep(lathe([[0, 0], [R * 0.96, 0], [R, capH * 0.08], [R, capH * 0.55], [R * 0.97, capH * 0.78], [R * 0.88, capH * 0.94], [R * 0.74, capH], [0, capH * 1.02]], 56));
  const capTop = keep(new PlaneGeometry({
    width: R * 1.48,
    height: R * 1.48
  }));
  // Each bumper's glass is its own material, so it blazes alone on a hit.
  const glassFor = () => keep(new Material3D({
    baseColor: cap3d.glass,
    roughness: 0.08,
    metallic: 0,
    alphaMode: "blend",
    alpha: 0.9,
    clearcoat: {
      factor: 1,
      roughness: 0.04
    },
    emissive: {
      color: cap3d.light,
      strength: cap3d.glassIdle
    }
  }));
  const bumpers = table.bumpers.map((b, i) => {
    const tint = cap3d.colors[i % cap3d.colors.length];
    const [x, z] = b.center;
    place(new Mesh3D({
      geometry: skirtGeometry,
      material: skirtMaterial,
      castShadow: false
    }), x, 0, z);
    const glass = glassFor();
    place(upright(new Mesh3D({
      geometry: body,
      material: glass
    })), x, 0, z);
    const ring = place(upright(new Mesh3D({
      geometry: ringGeometry,
      material: materials.steel
    })), x, height * cap3d.ring.rest, z);
    const glow = keep(new Material3D({
      baseColor: tint,
      roughness: cap3d.roughness,
      metallic: 0,
      emissive: {
        color: tint,
        strength: cap3d.idle
      }
    }));
    place(upright(new Mesh3D({
      geometry: cap,
      material: glow
    })), x, bodyTop, z);
    return {
      glow,
      glass,
      // The printed top, laid on once the art loads.
      top: null,
      at: [x, bodyTop + capH * 1.02 + 0.0003, z],
      tint,
      ring,
      kicker: sim.kickers.find(k => k.part.id === b.id)
    };
  });
  // Cap tops: the molded cap seen from above, its color deepening toward
  // the rim, a white printed ring and the radiation symbol in black.
  const decals = {
    alive: true
  };
  owned.push({
    destroy: () => decals.alive = false
  });
  void Promise.resolve().then(() => {
    if (!decals.alive) return;
    bumpers.forEach(bumper => {
      const size = 512;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const g = canvas.getContext("2d");
      if (g === null) return;
      const c = size / 2;
      const hexOf = n => `#${n.toString(16).padStart(6, "0")}`;
      g.beginPath();
      g.arc(c, c, c, 0, Math.PI * 2);
      g.fillStyle = "#0a0a0c";
      g.fill();
      g.beginPath();
      g.arc(c, c, c * 0.9, 0, Math.PI * 2);
      g.fillStyle = "#f4efe4";
      g.fill();
      g.beginPath();
      g.arc(c, c, c * 0.84, 0, Math.PI * 2);
      const field = g.createRadialGradient(c, c, 0, c, c, c * 0.84);
      field.addColorStop(0, "#f0c060");
      field.addColorStop(0.55, hexOf(bumper.tint));
      field.addColorStop(1, "#5c3a08");
      g.fillStyle = field;
      g.fill();
      // The radiation symbol: three blades round a center disc, printed
      // small in dark brown ink, rubbed thin in places by the ball.
      g.fillStyle = "rgba(36,20,6,0.9)";
      [0, 1, 2].forEach(k => {
        const mid = -Math.PI / 2 + k * Math.PI * 2 / 3;
        g.beginPath();
        g.arc(c, c, c * 0.5, mid - Math.PI / 6, mid + Math.PI / 6);
        g.arc(c, c, c * 0.17, mid + Math.PI / 6, mid - Math.PI / 6, true);
        g.closePath();
        g.fill();
      });
      g.beginPath();
      g.arc(c, c, c * 0.1, 0, Math.PI * 2);
      g.fill();
      // Wear: fine pale scuffs across the print and the plastic.
      let seed = 9301 + bumpers.indexOf(bumper) * 49297;
      const rand = () => {
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      };
      for (let k = 0; k < 900; k += 1) {
        const ang = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * c * 0.82;
        g.fillStyle = `rgba(255,236,200,${0.05 + rand() * 0.12})`;
        g.fillRect(c + Math.cos(ang) * r, c + Math.sin(ang) * r, 1 + rand() * 3, 1);
      }
      g.beginPath();
      g.arc(c, c, c * 0.84, 0, Math.PI * 2);
      g.lineWidth = size * 0.012;
      g.strokeStyle = "#0a0a0c";
      g.stroke();
      const texture = new Texture({
        source: new CanvasSource({
          resource: canvas,
          autoGenerateMipmaps: true,
          scaleMode: "linear",
          maxAnisotropy: 4
        })
      });
      keep(ownTexture(texture));
      const top = keep(new Material3D({
        baseColor: 0xffffff,
        baseColorTexture: texture,
        roughness: tokens.bumperCap.roughness,
        metallic: 0,
        alphaMode: "mask",
        alphaCutoff: 0.5,
        emissive: {
          texture,
          strength: tokens.bumperCap.idle
        }
      }));
      const decal = place(new Mesh3D({
        geometry: capTop,
        material: top,
        castShadow: false
      }), ...bumper.at);
      decal.rotation.x = -Math.PI / 2;
      bumper.top = top;
    });
  }).catch(() => undefined);
  // -------------------------------------------------------------------------
  // Targets
  // -------------------------------------------------------------------------
  // A real target: a molded face (white or colored plastic) on a black
  // bracket that holds it a little off the playfield, the bracket's foot
  // screwed down behind it.
  const targetBlack = keep(new Material3D({
    baseColor: 0x101012,
    roughness: 0.4,
    metallic: 0
  }));
  const targets = sim.targets.map(t => {
    const spec = t.part.kind === "drop" ? devices.drop : devices.standup;
    const holder = new Container3D();
    holder.position.set(t.center[0], 0, t.center[1]);
    holder.rotation.y = facingYaw(t.facing);
    root.addChild(holder);
    const mesh = new Container3D();
    holder.addChild(mesh);
    const face = new Mesh3D({
      geometry: box,
      material: t.part.kind === "drop" ? materials.dropTarget : materials.standup
    });
    face.position.set(0, spec.height * 0.62, spec.thickness * 0.15);
    face.scale.set(spec.width, spec.height * 0.62, spec.thickness * 0.7);
    mesh.addChild(face);
    const bracket = new Mesh3D({
      geometry: box,
      material: targetBlack
    });
    bracket.position.set(0, spec.height * 0.3, -spec.thickness * 0.35);
    bracket.scale.set(spec.width * 0.5, spec.height * 0.6, spec.thickness * 0.5);
    mesh.addChild(bracket);
    const foot = new Mesh3D({
      geometry: box,
      material: targetBlack
    });
    foot.position.set(0, 0.001, -spec.thickness * 1.2);
    foot.scale.set(spec.width * 0.7, 0.002, spec.thickness * 1.6);
    holder.addChild(foot);
    return {
      mesh,
      target: t,
      height: spec.height,
      sunk: 0
    };
  });
  // -------------------------------------------------------------------------
  // Doors: a cast-iron furnace door on a steel hinge bar, swinging back and
  // up: rivets at its corners and the fire showing through three slots.
  // -------------------------------------------------------------------------
  const doorIron = keep(new Material3D({
    ...tokens.castIron
  }));
  const doorFire = keep(new Material3D({
    ...tokens.molten,
    emissive: {
      color: tokens.molten.glow,
      strength: 0
    }
  }));
  const doors = sim.doors.map(d => {
    const {
      height,
      thickness,
      openDegrees
    } = devices.door;
    const holder = new Container3D();
    holder.position.set(d.spec.center[0], height, d.spec.center[1]);
    holder.rotation.y = facingYaw(d.spec.facing);
    root.addChild(holder);
    const hinge = new Container3D();
    holder.addChild(hinge);
    const panel = place(new Mesh3D({
      geometry: box,
      material: doorIron
    }), 0, -height / 2, 0, hinge);
    panel.scale.set(d.spec.width, height, thickness);
    const front = thickness / 2 + 0.0004;
    [-0.25, 0, 0.25].forEach(k => {
      const slot = place(new Mesh3D({
        geometry: box,
        material: doorFire,
        castShadow: false
      }), 0, -height / 2 + k * height, front, hinge);
      slot.scale.set(d.spec.width * 0.62, height * 0.07, 0.0008);
    });
    [-1, 1].forEach(sx => [-1, 1].forEach(sy => {
      const rivet = place(new Mesh3D({
        geometry: box,
        material: materials.steel,
        castShadow: false
      }), sx * d.spec.width * 0.4, -height / 2 + sy * height * 0.4, front, hinge);
      rivet.scale.set(0.0022, 0.0022, 0.0012);
    }));
    const bar = place(new Mesh3D({
      geometry: box,
      material: materials.steel
    }), 0, 0, 0, holder);
    bar.scale.set(d.spec.width + 0.008, 0.003, 0.003);
    return {
      hinge,
      door: d,
      open: openDegrees * Math.PI / 180
    };
  });
  // -------------------------------------------------------------------------
  // Spinners, gates, saucers
  // -------------------------------------------------------------------------
  const spinners = table.spinners.map(s => {
    const holder = new Container3D();
    holder.position.set(s.center[0], devices.spinner.height, s.center[1]);
    holder.rotation.y = Math.atan2(-s.facing[1], s.facing[0]) + Math.PI / 2;
    root.addChild(holder);
    const flap = new Container3D();
    holder.addChild(flap);
    const plate = place(new Mesh3D({
      geometry: box,
      material: materials.spinnerFlap
    }), 0, -0.012, 0, flap);
    plate.scale.set(s.width * 0.92, 0.022, 0.0015);
    const wire = place(new Mesh3D({
      geometry: box,
      material: materials.steel
    }), 0, 0, 0, holder);
    wire.scale.set(s.width * 1.1, 0.002, 0.002);
    return {
      flap,
      state: sim.switches.find(w => w.spinner?.id === s.id)?.spinner
    };
  });
  table.gates.forEach(g => {
    const dx = g.to[0] - g.from[0];
    const dz = g.to[1] - g.from[1];
    const plate = place(new Mesh3D({
      geometry: box,
      material: materials.steel
    }), (g.from[0] + g.to[0]) / 2, devices.gate.height * 0.6, (g.from[1] + g.to[1]) / 2);
    plate.scale.set(Math.hypot(dx, dz), devices.gate.height * 0.8, devices.gate.thickness);
    plate.rotation.y = Math.atan2(-dz, dx);
  });
  const hole = keep(new CylinderGeometry({
    radiusTop: devices.saucer.radius * 1.5,
    radiusBottom: devices.saucer.radius * 1.2,
    height: 0.002,
    radialSegments: 28
  }));
  const lip = keep(new TorusGeometry({
    radius: devices.saucer.radius * 1.55,
    tube: 0.0018,
    radialSegments: 8,
    tubularSegments: 32
  }));
  table.saucers.forEach(s => {
    place(new Mesh3D({
      geometry: hole,
      material: materials.saucer,
      castShadow: false
    }), s.center[0], 0.0006, s.center[1]);
    place(new Mesh3D({
      geometry: lip,
      material: materials.steel
    }), s.center[0], 0.0015, s.center[1]);
  });
  // -------------------------------------------------------------------------
  // Ramps
  // -------------------------------------------------------------------------
  // Brushed stainless sheet ramps, their wall tops rolled into chrome rims.
  // The grain: fine streaks of slightly lighter and darker steel running
  // down the ramp (the sheet's UVs run with the table), with a few longer
  // scratches, drawn once and tiled.
  const grain = (() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext("2d");
    if (g !== null) {
      g.fillStyle = "rgb(200,200,200)";
      g.fillRect(0, 0, size, size);
      let n = 2463534242;
      const rand = () => {
        n ^= n << 13;
        n ^= n >>> 17;
        n ^= n << 5;
        return (n >>> 0) / 4294967296;
      };
      for (let k = 0; k < 2200; k += 1) {
        const x = rand() * size;
        const shade = 165 + rand() * 85;
        g.fillStyle = `rgba(${shade},${shade},${shade},${0.12 + rand() * 0.24})`;
        g.fillRect(x, rand() * size, 0.6 + rand() * 0.8, 20 + rand() * 200);
      }
      for (let k = 0; k < 40; k += 1) {
        g.fillStyle = `rgba(255,255,255,${0.12 + rand() * 0.2})`;
        g.fillRect(rand() * size, rand() * size, 0.5, 40 + rand() * 140);
      }
    }
    const texture = new Texture({
      source: new CanvasSource({
        resource: canvas,
        autoGenerateMipmaps: true,
        scaleMode: "linear",
        addressMode: "repeat",
        maxAnisotropy: 8
      })
    });
    keep(ownTexture(texture));
    return texture;
  })();
  const plastic = keep(new Material3D({
    ...tokens.rampMetal.sheet,
    baseColorTexture: grain,
    // A thin lacquer over brushed steel: a soft sheen, not a mirror, so
    // the sheet shows its grain and form instead of the room's lights.
    clearcoat: {
      factor: 0.3,
      roughness: 0.18
    },
    doubleSided: true
  }));
  const sheet = (surface, material, castShadow) => surface.indices.length > 0 && root.addChild(new Mesh3D({
    geometry: keep(surfaceGeometry(surface)),
    material,
    castShadow
  }));
  const rim = keep(new Material3D({
    ...tokens.rampMetal.rim
  }));
  table.ramps.forEach(ramp => {
    const climb = plasticOf(ramp);
    [rampFloor(climb), ...rampWalls(climb), ...rampEnds(climb)].forEach(s => sheet(s, plastic, false));
    // The raised end of the sheet stands on two steel posts with flanges,
    // bolted to the playfield, as real ramps are carried.
    const top = climb.path[climb.path.length - 1];
    const prev = climb.path[climb.path.length - 4];
    const tx = top[0] - prev[0];
    const tz = top[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    [-1, 1].forEach(side => {
      const px = top[0] + -tz / tl * side * (ramp.width / 2 - 0.004);
      const pz = top[1] + tx / tl * side * (ramp.width / 2 - 0.004);
      const h = top[2] - 0.0015;
      const support = new Mesh3D({
        geometry: keep(lathe([[0, 0], [0.0055, 0], [0.0055, 0.0015], [0.0022, 0.0025], [0.0022, h], [0, h]], 16)),
        material: materials.steel
      });
      support.rotation.x = -Math.PI / 2;
      support.position.set(px, 0, pz);
      root.addChild(support);
    });
    rampRims(climb).forEach(points => root.addChild(new Mesh3D({
      geometry: keep(tube(points, tokens.rampMetal.rimRadius, 10)),
      material: rim,
      castShadow: false
    })));
    // The steel entrance flap the ball rolls up onto.
    const [ax, az] = ramp.path[0];
    const [bx, bz] = ramp.path[1];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const flap = tokens.rampMetal.flap;
    const lip = place(new Mesh3D({
      geometry: box,
      material: materials.steel,
      castShadow: false
    }), ax + (bx - ax) / len * flap.length * 0.5, flap.thickness / 2, az + (bz - az) / len * flap.length * 0.5);
    lip.scale.set(ramp.width * 1.04, flap.thickness, flap.length);
    lip.rotation.y = Math.atan2(bx - ax, bz - az);
    const wire = wireOf(ramp);
    if (wire === null) return;
    wireHoops(wire).forEach(points => root.addChild(new Mesh3D({
      geometry: keep(tube(points, devices.wire.hoops.radius, 5)),
      material: materials.steel
    })));
    wireRails(wire).forEach(points => place(new Mesh3D({
      geometry: keep(tube(points, devices.wire.radius, 6)),
      material: materials.steel
    }), 0, 0, 0));
  });
  // -------------------------------------------------------------------------
  // Plunger
  // -------------------------------------------------------------------------
  const {
    travel,
    depth
  } = config.plunger;
  const look = config.plungerLook;
  const axisY = config.ball.radius;
  const plungerRest = table.launch[1] + config.ball.radius + depth / 2 + 0.0005;
  const wallInner = table.length / 2;
  const wallOuter = wallInner + (table.walls[0]?.thickness ?? 0.02);
  const knobRest = wallOuter + look.exposed;
  const chrome = keep(new Material3D({
    ...tokens.materials.steel,
    roughness: 0.12,
    doubleSided: true
  }));
  const ruby = keep(new Material3D({
    baseColor: tokens.plungerKnob.baseColor,
    roughness: tokens.plungerKnob.roughness,
    alpha: tokens.plungerKnob.alpha,
    doubleSided: true
  }));
  const rubberTip = keep(new Material3D({
    baseColor: 0x121214,
    roughness: 0.62,
    metallic: 0,
    doubleSided: true
  }));
  const plunger = new Container3D();
  plunger.position.set(table.launch[0], axisY, plungerRest);
  root.addChild(plunger);
  const turned = (profile, material, z) => place(new Mesh3D({
    geometry: keep(lathe(profile, 24)),
    material
  }), 0, 0, z, plunger);
  turned(look.tip, rubberTip, -depth / 2);
  turned([[look.shaft, 0], [look.shaft, knobRest - plungerRest]], chrome, depth / 2);
  turned(look.ferrule, chrome, knobRest - plungerRest);
  // A ball knob: a short neck, then a sphere, round from every angle.
  const knobR = tokens.plungerKnob.radius;
  const neck = 0.004;
  const knob = [[look.shaft * 1.6, 0], [look.shaft * 1.9, neck * 0.6], ...Array.from({
    length: 17
  }, (_, k) => {
    const start = -Math.asin(look.shaft * 1.9 / knobR);
    const a = start + (Math.PI / 2 - start) * k / 16;
    return [Math.max(0, Math.cos(a) * knobR), neck + knobR + Math.sin(a) * knobR];
  })];
  turned(knob, ruby, knobRest - plungerRest + look.ferruleLength);
  const plate = place(new Mesh3D({
    geometry: keep(lathe(look.plate, 32)),
    material: chrome
  }), table.launch[0], axisY, wallOuter);
  plate.castShadow = false;
  const springRest = wallInner - (plungerRest + depth / 2);
  const spring = place(new Mesh3D({
    geometry: keep(coil(look.turns, look.springRadius, look.wire, springRest)),
    material: chrome
  }), table.launch[0], axisY, plungerRest + depth / 2);
  // -------------------------------------------------------------------------
  // Per-frame state
  // -------------------------------------------------------------------------
  const sync = alpha => {
    const pull = sim.plunger.previousPull + (sim.plunger.pull - sim.plunger.previousPull) * alpha;
    plunger.position.z = plungerRest + pull * travel;
    spring.position.z = plungerRest + depth / 2 + pull * travel;
    spring.scale.z = (springRest - pull * travel) / springRest;
    const now = sim.time;
    bumpers.forEach(({
      glow,
      glass,
      top,
      ring,
      kicker
    }) => {
      const look = tokens.bumperCap;
      const since = kicker === undefined || kicker.firedAt < 0 ? Infinity : now - kicker.firedAt;
      const fade = Math.max(0, 1 - since / look.flashTime);
      const strength = look.idle + fade * (look.flash - look.idle);
      if (glow.emissive) glow.emissive.strength = strength;
      if (top?.emissive) top.emissive.strength = strength;
      // The glass blazes green on a hit and keeps a faint glow at rest.
      if (glass.emissive) glass.emissive.strength = look.glassIdle + fade * (look.glassFlash - look.glassIdle);
      // The ring snaps down onto the ball and springs back.
      const snap = since < look.ring.time ? 1 - since / look.ring.time : 0;
      ring.position.y = devices.bumper.height * (look.ring.rest - snap * (look.ring.rest - look.ring.down));
    });
    // The plastics flare with the bulbs under them when a sling kicks.
    plasticGlow.forEach(({
      material,
      kicker
    }) => {
      const since = kicker === undefined || kicker.firedAt < 0 ? Infinity : now - kicker.firedAt;
      const flare = Math.max(0, 1 - since / tokens.slingPlastic.flareTime);
      if (material.emissive) material.emissive.strength = tokens.slingPlastic.glow + flare * (tokens.slingPlastic.flare - tokens.slingPlastic.glow);
    });
    slings.forEach(({
      rubber,
      face,
      kicker,
      rest
    }) => {
      const since = kicker === undefined || kicker.firedAt < 0 ? Infinity : now - kicker.firedAt;
      const out = since < tokens.slingKick.time ? Math.sin(since / tokens.slingKick.time * Math.PI) * tokens.slingKick.travel : 0;
      rubber.position.x = rest.x + face.normal.x * out;
      rubber.position.z = rest.z + face.normal.z * out;
    });
    targets.forEach(t => {
      const goal = t.target.down ? 1 : 0;
      t.sunk += Math.sign(goal - t.sunk) * Math.min(Math.abs(goal - t.sunk), 0.25);
      t.mesh.position.y = -t.sunk * t.height * 0.98;
    });
    doors.forEach(({
      hinge,
      door,
      open
    }) => {
      const t = door.swing;
      hinge.rotation.x = t * t * (3 - 2 * t) * open;
    });
    spinners.forEach(({
      flap,
      state
    }) => {
      if (state === undefined) return;
      flap.rotation.x = state.previousAngle + (state.angle - state.previousAngle) * alpha;
    });
  };
  return {
    sync,
    destroy: () => owned.forEach(item => item.destroy())
  };
};