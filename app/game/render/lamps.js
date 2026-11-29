/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the light under the playfield inserts and the printing over
// them. The insert's colored plastic is in the playfield art; over it this
// lays the bulb's light in the insert's exact shape, hottest over the bulb and
// falling off toward the rim, which the rules turn off, on or blinking; and
// over that the insert's printing (black ring, words, the clear coat's
// glint). So a lit insert glows through its plastic with its printing crisp
// on top, as a real one does. Light and printing share a center, so the
// printing, nearer the camera, always draws over the light.
// Ladder inserts follow their shot's insert and chase toward it as it blinks.
import { Container3D, FlatMaterial, Material3D, Mesh3D, PlaneGeometry } from "@pixi/3d";
import { CanvasSource, Texture } from "pixi.js";
import { tokens } from "../../tokens.js";
import { insertAngle, insertOutline, insertSize } from "./insertShape.js";
import { laddersOf, litNow } from "./lampState.js";
// Half the side of the square a lamp's light is drawn in (meters).
const extentOf = lamp => insertSize(lamp) * (lamp.shape === "arch" ? 1.9 : 1.05);
// The light through one insert: its shape, white, hottest at the bulb.
const lightCanvas = (lamp, size = 128) => {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g === null) return null;
  const e = extentOf(lamp);
  const s = insertSize(lamp);
  const k = size / (2 * e);
  g.setTransform(k, 0, 0, k, size / 2, size / 2);
  g.beginPath();
  insertOutline(lamp).forEach(([x, z], i) => i === 0 ? g.moveTo(x, z) : g.lineTo(x, z));
  g.closePath();
  // The bulb sits under the middle of a circle or arch and toward the
  // back of an arrow's body.
  const bx = lamp.shape === "arrow" ? -s * 0.2 : 0;
  const {
    hot,
    rim
  } = tokens.lamps.falloff;
  const light = g.createRadialGradient(bx, 0, 0, bx, 0, s * 1.25);
  light.addColorStop(0, `rgba(255,255,255,${hot})`);
  light.addColorStop(0.45, `rgba(255,255,255,${(hot + rim) / 2})`);
  light.addColorStop(1, `rgba(255,255,255,${rim})`);
  g.fillStyle = light;
  g.fill();
  return canvas;
};
const lightTexture = lamp => {
  const canvas = lightCanvas(lamp);
  return canvas === null ? Texture.WHITE : canvasTexture(canvas);
};
// The printing over one insert: the clear coat's glint, the black ring and
// the words, white outlined in black, in the insert's own frame.
// Also the ink alone (the dark part of the lettering), for cutting out of
// the light so a lit insert's words stay crisp, as printed ink blocks the
// bulb on a real insert.
const printLayers = lamp => {
  const art = tokens.art;
  const size = PRINT_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g === null) return null;
  const e = extentOf(lamp);
  const s = insertSize(lamp);
  const k = size / (2 * e);
  const hex = n => `#${n.toString(16).padStart(6, "0")}`;
  g.setTransform(k, 0, 0, k, size / 2, size / 2);
  g.beginPath();
  insertOutline(lamp).forEach(([x, z], i) => i === 0 ? g.moveTo(x, z) : g.lineTo(x, z));
  g.closePath();
  g.save();
  g.clip();
  // The clear coat's glint: a soft pale sheen over the upper part and a
  // crisp small highlight, as light catches a domed insert.
  const glint = g.createLinearGradient(0, -s, 0, s * 0.3);
  glint.addColorStop(0, "rgba(255,255,255,0.2)");
  glint.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glint;
  g.fill();
  g.beginPath();
  g.ellipse(-s * 0.32, -s * 0.42, s * 0.22, s * 0.09, -0.5, 0, Math.PI * 2);
  g.fillStyle = "rgba(255,255,255,0.32)";
  g.fill();
  g.restore();
  // The insert's edge: a thin bright bevel inside the black ring.
  g.beginPath();
  insertOutline(lamp).forEach(([x, z], i) => i === 0 ? g.moveTo(x * 0.9, z * 0.9) : g.lineTo(x * 0.9, z * 0.9));
  g.closePath();
  g.lineWidth = art.keyline * 0.7;
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.stroke();
  g.beginPath();
  insertOutline(lamp).forEach(([x, z], i) => i === 0 ? g.moveTo(x, z) : g.lineTo(x, z));
  g.closePath();
  g.lineJoin = "round";
  g.lineWidth = art.keyline * tokens.lamps.ring;
  g.strokeStyle = hex(art.surround);
  g.stroke();
  if (lamp.text === undefined) return {
    print: canvas,
    ink: null
  };
  // Words fitted inside the shape: arrows read along their body (turned
  // around when the arrow points left), the rest stack a word to a line,
  // upright. The size is the largest at which every line, outline stroke
  // included, sits inside the insert with a margin.
  const angle = insertAngle(lamp);
  const words = lamp.shape === "arrow" ? [lamp.text] : lamp.text.split(" ");
  const center = lamp.shape === "arrow" ? {
    x: -s * 0.3,
    y: 0
  } : lamp.shape === "arch" ? {
    x: 0,
    y: s * 0.3
  } : {
    x: 0,
    y: 0
  };
  const flip = lamp.shape === "arrow" && Math.cos(angle) < -0.01;
  const inside = new Path2D();
  insertOutline(lamp).forEach(([x, z], i) => {
    const px = size / 2 + x * k * 0.84;
    const py = size / 2 + z * k * 0.84;
    if (i === 0) inside.moveTo(px, py);else inside.lineTo(px, py);
  });
  inside.closePath();
  const light = ["white", "amber", "orange"].includes(lamp.tone);
  const lineHeight = 0.9;
  const strokeFor = px => px * (light ? 0.14 : 0.2);
  const fits = px => {
    g.font = `900 ${px}px ${art.font}`;
    const stroke = strokeFor(px);
    return words.every((word, i) => {
      const w = g.measureText(word).width / 2 + stroke;
      const h = px * 0.38 + stroke;
      const cy = size / 2 + center.y * k + (i - (words.length - 1) / 2) * px * lineHeight;
      const cx = size / 2 + center.x * k;
      return [[cx - w, cy - h], [cx + w, cy - h], [cx - w, cy + h], [cx + w, cy + h]].every(([x, y]) => g.isPointInPath(inside, x, y));
    });
  };
  g.setTransform(1, 0, 0, 1, 0, 0);
  let lo = 4;
  let hi = size;
  for (let step = 0; step < 14; step += 1) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;else hi = mid;
  }
  const px = lo;
  g.translate(size / 2 + center.x * k, size / 2 + center.y * k);
  if (flip) g.rotate(Math.PI);
  g.font = `900 ${px}px ${art.font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  // Light plastic (white, amber, orange) carries black words, edged in
  // white; dark plastic carries white words edged in black.
  g.lineJoin = "round";
  g.lineWidth = strokeFor(px);
  g.strokeStyle = light ? "rgba(255,255,255,0.85)" : hex(art.insertInk);
  g.fillStyle = light ? hex(art.insertInk) : "#ffffff";
  words.forEach((word, i) => {
    const y = (i - (words.length - 1) / 2) * px * lineHeight;
    g.strokeText(word, 0, y + px * 0.04);
    g.fillText(word, 0, y + px * 0.04);
  });
  // The ink layer: the same lettering, only its dark part (the fill on
  // light plastic, the outline on dark).
  const ink = document.createElement("canvas");
  ink.width = size;
  ink.height = size;
  const i2 = ink.getContext("2d");
  if (i2 !== null) {
    i2.setTransform(g.getTransform());
    i2.font = g.font;
    i2.textAlign = "center";
    i2.textBaseline = "middle";
    i2.lineJoin = "round";
    i2.lineWidth = g.lineWidth;
    i2.fillStyle = "#000";
    i2.strokeStyle = "#000";
    words.forEach((word, i) => {
      const y = (i - (words.length - 1) / 2) * px * lineHeight;
      if (light) i2.fillText(word, 0, y + px * 0.04);else i2.strokeText(word, 0, y + px * 0.04);
    });
  }
  return {
    print: canvas,
    ink
  };
};
const PRINT_SIZE = 256;
const canvasTexture = canvas => new Texture({
  source: new CanvasSource({
    resource: canvas,
    autoGenerateMipmaps: true,
    scaleMode: "linear"
  })
});
export const createLampsView = (root, lamps) => {
  const ladders = laddersOf(lamps);
  const plane = new PlaneGeometry({
    width: 1,
    height: 1,
    flipV: true
  });
  const views = lamps.map(lamp => {
    const texture = lightTexture(lamp);
    const material = new FlatMaterial({
      baseColor: tokens.lamps.tones[lamp.tone],
      baseColorTexture: texture,
      alphaMode: "blend",
      alpha: 0
    });
    material.state.blendMode = "add";
    material.state.depthMask = false;
    // Turned to the insert's direction, then laid flat on the playfield.
    const holder = new Container3D();
    holder.position.set(lamp.center[0], 0.0003, lamp.center[1]);
    holder.rotation.y = -insertAngle(lamp);
    const mesh = new Mesh3D({
      geometry: plane,
      material,
      castShadow: false
    });
    const side = extentOf(lamp) * 2;
    mesh.scale.set(side, side, 1);
    mesh.rotation.x = -Math.PI / 2;
    holder.addChild(mesh);
    root.addChild(holder);
    return {
      lamp,
      material,
      texture,
      holder,
      level: 0
    };
  });
  // The printing goes on once the display font has loaded.
  const printed = [];
  const state = {
    alive: true
  };
  document.fonts.load(`900 64px ${tokens.art.font}`).catch(() => undefined).then(() => {
    if (!state.alive) return;
    views.forEach(view => {
      const {
        lamp,
        holder
      } = view;
      const layers = printLayers(lamp);
      if (layers === null) return;
      const texture = canvasTexture(layers.print);
      // Cut the ink out of the bulb's light.
      if (layers.ink !== null) {
        const cut = lightCanvas(lamp, PRINT_SIZE);
        const cg = cut?.getContext("2d");
        if (cut != null && cg != null) {
          cg.globalCompositeOperation = "destination-out";
          cg.drawImage(layers.ink, 0, 0);
          const lit = canvasTexture(cut);
          view.material.textures.baseColor = lit;
          view.texture.destroy(true);
          view.texture = lit;
        }
      }
      const material = new Material3D({
        ...tokens.materials.playfield,
        baseColor: 0xffffff,
        baseColorTexture: texture,
        alphaMode: "blend"
      });
      const mesh = new Mesh3D({
        geometry: plane,
        material,
        castShadow: false
      });
      const side = extentOf(lamp) * 2;
      mesh.scale.set(side, side, 1);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.0004;
      holder.addChild(mesh);
      printed.push(material, {
        destroy: () => texture.destroy(true)
      });
    });
  });
  const clock = {
    last: 0
  };
  return {
    sync: (time, state) => {
      const dt = Math.min(0.1, Math.max(0, time - clock.last));
      clock.last = time;
      views.forEach(view => {
        const lit = litNow(view.lamp, state, time, ladders);
        // Incandescent-quick: on in 30 ms, off in 80 ms.
        const goal = lit ? 1 : 0;
        view.level = goal > view.level ? Math.min(1, view.level + dt / 0.03) : Math.max(0, view.level - dt / 0.08);
        view.material.alpha = view.level * (view.lamp.tone === "white" ? tokens.lamps.litWhite : tokens.lamps.lit);
      });
    },
    destroy: () => {
      state.alive = false;
      printed.forEach(item => item.destroy());
      views.forEach(({
        material,
        texture
      }) => {
        material.destroy();
        texture.destroy(true);
      });
      plane.destroy();
    }
  };
};