/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the head of the cabinet, standing on its back end as on a
// real machine: a black backbox with chrome trim whose speaker panel carries
// two speaker grilles and an orange 128x32 dot-matrix display. The display
// shows the score (rolling up), the ball, the running mode with its timer,
// the jackpot, tilt warnings and every callout. It is redrawn only when what
// it shows changes, so it costs nothing on most frames.
import { Container3D, CubeGeometry, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, TorusGeometry } from "@pixi/3d";
import { CanvasSource, Texture } from "pixi.js";
import { config } from "../../config.js";
import { formatScore } from "../../lib/utils.js";
import { en as strings } from "../../locales/en.js";
import { tokens } from "../../tokens.js";
// A 5x7 pixel font: each glyph is seven rows of five bits.
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "10001", "11001", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00110", "00100", "01000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "×": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"]
};
// Callouts big enough for an effect on the display.
const BIG = new Set(["jackpot", "superJackpot", "multiball", "wizard", "modeComplete", "extraBall", "ballLocked", "skillShot"]);
// The dot shades, off to full, as RGB.
// Callouts with a pixel animation, and how long (in display frames) the
// animation plays alone before the words come up.
const ANIMATION = {
  ballLocked: {
    name: "load",
    intro: 24
  },
  multiball: {
    name: "invade",
    intro: 22
  },
  wizard: {
    name: "invade",
    intro: 22
  },
  lockLit: {
    name: "flyby",
    intro: 0
  }
};
// A saucer in pixels: dome, hull and a row of running lights ("o").
const SAUCER = ["     ###     ", "    #####    ", "  #########  ", "#############", " o o o o o o ", "  #########  "];
const FLAT_SHADES = tokens.dmd.flat.map(hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
const SHADES = tokens.dmd.shades.map(hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
const DOTS_X = 128;
const DOTS_Y = 32;
const PITCH = 8; // texture pixels per dot
// The backglass art: night over a small town, searchlights crossing, two
// saucers throwing green beams, and the machine's name across the top. No
// figures: the poster is sky, light, machines and type.
const backglassTexture = aspect => {
  const w = 1024;
  const h = Math.round(w / aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (g === null) return Texture.WHITE;
  const b = tokens.backglass;
  // Sky: deep night, warming to a burning horizon.
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, b.skyTop);
  sky.addColorStop(0.62, b.skyMid);
  sky.addColorStop(1, b.horizon);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // Stars.
  let n = 1234567;
  const rand = () => {
    n = n * 16807 % 2147483647;
    return n / 2147483647;
  };
  for (let k = 0; k < 160; k += 1) {
    g.fillStyle = `rgba(255,240,210,${0.25 + rand() * 0.6})`;
    const r = rand() < 0.9 ? 1 : 2;
    g.fillRect(rand() * w, rand() * h * 0.6, r, r);
  }
  // Searchlights from the town, crossing.
  g.globalCompositeOperation = "lighter";
  [[0.18, -0.42], [0.42, 0.28], [0.7, -0.2], [0.86, 0.36]].forEach(([foot, lean]) => {
    g.save();
    g.translate(w * foot, h * 0.92);
    g.rotate(lean);
    const beam = g.createLinearGradient(0, 0, 0, -h * 1.1);
    beam.addColorStop(0, "rgba(255,236,200,0.34)");
    beam.addColorStop(1, "rgba(255,236,200,0)");
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(-6, 0);
    g.lineTo(6, 0);
    g.lineTo(h * 0.16, -h * 1.1);
    g.lineTo(-h * 0.16, -h * 1.1);
    g.closePath();
    g.fill();
    g.restore();
  });
  // Two saucers over the town, each throwing a green beam down.
  const saucer = (x, y, r) => {
    const beam = g.createLinearGradient(0, y, 0, h * 0.9);
    beam.addColorStop(0, "rgba(120,255,190,0.45)");
    beam.addColorStop(1, "rgba(120,255,190,0.04)");
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(x - r * 0.35, y);
    g.lineTo(x + r * 0.35, y);
    g.lineTo(x + r * 1.1, h * 0.9);
    g.lineTo(x - r * 1.1, h * 0.9);
    g.closePath();
    g.fill();
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#c9cfd6";
    g.beginPath();
    g.ellipse(x, y, r, r * 0.26, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#8a9099";
    g.beginPath();
    g.ellipse(x, y + r * 0.08, r, r * 0.16, 0, 0, Math.PI);
    g.fill();
    g.fillStyle = "rgba(120,240,190,0.9)";
    g.beginPath();
    g.ellipse(x, y - r * 0.18, r * 0.36, r * 0.3, 0, Math.PI, 0);
    g.fill();
    for (let k = 0; k < 7; k += 1) {
      g.fillStyle = "#ffe6a0";
      g.beginPath();
      g.arc(x - r * 0.75 + k * r * 1.5 / 6, y + r * 0.02, r * 0.045, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = "lighter";
  };
  saucer(w * 0.24, h * 0.5, w * 0.075);
  saucer(w * 0.78, h * 0.42, w * 0.06);
  g.globalCompositeOperation = "source-over";
  // The town: rooftops, a church spire and a water tower in silhouette.
  g.fillStyle = b.town;
  g.beginPath();
  g.moveTo(0, h);
  let x = 0;
  while (x < w) {
    const bw = 30 + rand() * 70;
    const bh = h * (0.05 + rand() * 0.09);
    g.lineTo(x, h * 0.9 - bh);
    if (rand() < 0.4) g.lineTo(x + bw / 2, h * 0.9 - bh - h * 0.035);
    g.lineTo(x + bw, h * 0.9 - bh);
    x += bw;
  }
  g.lineTo(w, h);
  g.closePath();
  g.fill();
  g.fillRect(w * 0.6, h * 0.66, 8, h * 0.2);
  g.fillRect(w * 0.6 + 40, h * 0.66, 8, h * 0.2);
  g.beginPath();
  g.ellipse(w * 0.6 + 24, h * 0.64, 42, 26, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.1, h * 0.62);
  g.lineTo(w * 0.1 + 14, h * 0.8);
  g.lineTo(w * 0.1 - 14, h * 0.8);
  g.closePath();
  g.fill();
  // Lit windows.
  for (let k = 0; k < 60; k += 1) {
    g.fillStyle = `rgba(255,196,110,${0.5 + rand() * 0.5})`;
    g.fillRect(rand() * w, h * (0.84 + rand() * 0.12), 4, 5);
  }
  // The name, in the display face, cream with a red shadow and black keyline.
  const font = tokens.art.font;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  let size = h * 0.3;
  g.font = `900 ${size}px ${font}`;
  while (g.measureText("WHITEWOOD").width > w * 0.86) {
    size *= 0.95;
    g.font = `900 ${size}px ${font}`;
  }
  const ty = h * 0.3;
  g.lineJoin = "round";
  g.lineWidth = size * 0.12;
  g.strokeStyle = "#140805";
  g.strokeText("WHITEWOOD", w / 2, ty + size * 0.06);
  g.fillStyle = b.titleShadow;
  g.fillText("WHITEWOOD", w / 2, ty + size * 0.06);
  g.strokeText("WHITEWOOD", w / 2, ty);
  g.fillStyle = b.title;
  g.fillText("WHITEWOOD", w / 2, ty);
  // A thin cream frame inset from the glass edge, as printed on a real one.
  g.strokeStyle = "rgba(243,230,200,0.7)";
  g.lineWidth = 4;
  g.strokeRect(16, 16, w - 32, h - 32);
  return new Texture({
    source: new CanvasSource({
      resource: canvas,
      autoGenerateMipmaps: true,
      scaleMode: "linear",
      maxAnisotropy: 8
    })
  });
};
export const createBackbox = (root, backZ, width, pitchDegrees, feed) => {
  const look = config.backbox;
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
  // The head faces the player and the room light behind them, so its paint
  // is satin with no clear coat: a gloss coat would mirror that light back
  // as a silver sheet over the speaker panel.
  const paint = keep(new Material3D({
    baseColor: tokens.cabinetPaint.baseColor,
    roughness: 0.72,
    metallic: 0
  }));
  const chrome = keep(new Material3D({
    baseColor: 0x70757c,
    roughness: 0.42,
    metallic: 1
  }));
  const grille = keep(new Material3D({
    baseColor: 0x0b0b0d,
    roughness: 0.75,
    metallic: 0.3
  }));
  // Stands upright in the world on the cabinet's back end.
  const head = new Container3D();
  head.position.set(0, config.cabinet.headBase, backZ);
  // Leaned back toward the player so the display reads from the playing
  // view's height, as it does from a standing player's eye line.
  head.rotation.x = -((pitchDegrees + look.lean) * Math.PI) / 180;
  root.addChild(head);
  const part = (material, [x, y, z], [w, h, d]) => {
    const mesh = new Mesh3D({
      geometry: box,
      material,
      castShadow: false
    });
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    head.addChild(mesh);
    return mesh;
  };
  const W = width + look.overhang * 2;
  // The box, its speaker panel and chrome trim around the panel.
  part(paint, [0, look.height / 2, -look.depth / 2], [W, look.height, look.depth]);
  part(chrome, [0, look.panel + 0.003, 0.001], [W + 0.004, 0.006, 0.006]);
  part(chrome, [0, 0.003, 0.001], [W + 0.004, 0.006, 0.006]);
  [-1, 1].forEach(side => part(chrome, [side * (W + 0.002) / 2, look.height / 2, 0.001], [0.006, look.height, 0.006]));
  // Above the panel, the backglass: a 1950s picture poster printed on glass
  // and lit from behind, so it is drawn unlit. Painted once at load.
  const glassW = W - 0.03;
  const glassH = look.height - look.panel - 0.02;
  const plane = keep(new PlaneGeometry({
    width: 1,
    height: 1,
    flipV: true
  }));
  const art = backglassTexture(glassW / glassH);
  keep({
    destroy: () => art.destroy(true)
  });
  const glass = new Mesh3D({
    geometry: plane,
    material: keep(new FlatMaterial({
      baseColor: tokens.backglass.light,
      baseColorTexture: art
    })),
    castShadow: false
  });
  glass.position.set(0, look.panel + glassH / 2 + 0.01, 0.0026);
  glass.scale.set(glassW, glassH, 1);
  head.addChild(glass);
  // Speaker grilles: a dark perforated disc in a chrome ring, either side.
  const ring = keep(new TorusGeometry({
    radius: look.speaker,
    tube: 0.0035,
    radialSegments: 10,
    tubularSegments: 40
  }));
  // Perforated steel painted black: a hex pattern of holes, dark as the
  // cone behind them would read. The disc is opaque, so no cone is modelled
  // (one only ever showed as a sliver poking through the grille).
  const perforated = (() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext("2d");
    if (g !== null) {
      g.fillStyle = "#26282c";
      g.beginPath();
      g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#050506";
      const step = 9;
      for (let row = 0; row * step * 0.87 < size; row += 1) {
        for (let col = 0; col * step < size + step; col += 1) {
          const x = col * step + row % 2 * (step / 2);
          const y = row * step * 0.87;
          if (Math.hypot(x - size / 2, y - size / 2) > size / 2 - 6) continue;
          g.beginPath();
          g.arc(x, y, step * 0.32, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    return keep(new Texture({
      source: new CanvasSource({
        resource: canvas,
        autoGenerateMipmaps: true,
        scaleMode: "linear",
        maxAnisotropy: 4
      })
    }));
  })();
  const disc = keep(new PlaneGeometry({
    width: look.speaker * 2,
    height: look.speaker * 2
  }));
  const grilleFace = keep(new Material3D({
    baseColor: 0xffffff,
    baseColorTexture: perforated,
    roughness: 0.6,
    metallic: 0.4,
    alphaMode: "mask",
    alphaCutoff: 0.5
  }));
  [-1, 1].forEach(side => {
    const x = side * (look.display[0] / 2 + look.speaker + 0.03);
    const y = look.panel / 2;
    const r = new Mesh3D({
      geometry: ring,
      material: chrome,
      castShadow: false
    });
    r.rotation.x = Math.PI / 2;
    r.position.set(x, y, 0.003);
    head.addChild(r);
    const d = new Mesh3D({
      geometry: disc,
      material: grilleFace,
      castShadow: false
    });
    d.position.set(x, y, 0.0015);
    head.addChild(d);
  });
  // The display: a black bezel and the glowing dot matrix inside it.
  const [dw, dh] = look.display;
  part(grille, [0, look.panel / 2, 0.002], [dw + 0.016, dh + 0.016, 0.004]);
  // The lit dots: a 128x32 image in the dots' colors, uploaded small and
  // drawn with nearest filtering; a fixed mask in front cuts it into round
  // dots. Only the small image changes, so a redraw costs almost nothing.
  const lit = document.createElement("canvas");
  lit.width = DOTS_X;
  lit.height = DOTS_Y;
  const dg = lit.getContext("2d");
  const litImage = dg?.createImageData(DOTS_X, DOTS_Y);
  const raster = document.createElement("canvas");
  raster.width = DOTS_X;
  raster.height = DOTS_Y;
  const rg = raster.getContext("2d", {
    willReadFrequently: true
  });
  const source = new CanvasSource({
    resource: lit,
    scaleMode: "nearest"
  });
  const texture = keep(new Texture({
    source
  }));
  const screen = new Mesh3D({
    geometry: keep(new PlaneGeometry({
      width: dw,
      height: dh,
      flipV: true
    })),
    material: keep(new Material3D({
      // Matte: the room light in front would otherwise glint through
      // every hole in the mask and wash the unlit dots grey.
      baseColor: 0x000000,
      roughness: 0.85,
      metallic: 0,
      emissive: {
        texture,
        strength: look.glow
      }
    })),
    castShadow: false
  });
  screen.position.set(0, look.panel / 2, 0.0045);
  head.addChild(screen);
  const mask = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = DOTS_X * PITCH;
    canvas.height = DOTS_Y * PITCH;
    const g = canvas.getContext("2d");
    if (g !== null) {
      g.fillStyle = "#050302";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = "destination-out";
      for (let y = 0; y < DOTS_Y; y += 1) for (let x = 0; x < DOTS_X; x += 1) {
        g.beginPath();
        g.arc(x * PITCH + PITCH / 2, y * PITCH + PITCH / 2, PITCH * 0.4, 0, Math.PI * 2);
        g.fill();
      }
    }
    return keep(new Texture({
      source: new CanvasSource({
        resource: canvas,
        autoGenerateMipmaps: true,
        scaleMode: "linear"
      })
    }));
  })();
  const grid = new Mesh3D({
    geometry: keep(new PlaneGeometry({
      width: dw,
      height: dh,
      flipV: true
    })),
    material: keep(new FlatMaterial({
      baseColor: 0xffffff,
      baseColorTexture: mask,
      alphaMode: "blend"
    })),
    castShadow: false
  });
  grid.position.set(0, look.panel / 2, 0.0047);
  head.addChild(grid);
  // The display's orange glow spilling onto the panel around its bezel.
  const halo = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    if (g !== null) {
      const ramp = g.createRadialGradient(64, 32, 10, 64, 32, 64);
      ramp.addColorStop(0, "rgba(255,120,40,0.55)");
      ramp.addColorStop(1, "rgba(255,120,40,0)");
      g.fillStyle = ramp;
      g.fillRect(0, 0, 128, 64);
    }
    return keep(new Texture({
      source: new CanvasSource({
        resource: canvas,
        scaleMode: "linear"
      })
    }));
  })();
  const haloMaterial = keep(new FlatMaterial({
    baseColor: 0xffffff,
    baseColorTexture: halo,
    alphaMode: "blend",
    alpha: 0.16
  }));
  haloMaterial.state.blendMode = "add";
  haloMaterial.state.depthMask = false;
  const glowMesh = new Mesh3D({
    geometry: keep(new PlaneGeometry({
      width: dw * 1.25,
      height: dh * 1.7
    })),
    material: haloMaterial,
    castShadow: false
  });
  glowMesh.position.set(0, look.panel / 2, 0.0042);
  head.addChild(glowMesh);
  // ---------------------------------------------------------------------------
  // What the display shows
  // ---------------------------------------------------------------------------
  const font = tokens.art.font;
  const fit = (text, size, room) => {
    if (rg === null) return size;
    rg.font = `900 ${size}px ${font}`;
    const w = rg.measureText(text).width;
    return w > room ? Math.floor(size * room / w) : size;
  };
  const line = (text, x, y, size, align, shade = 1) => {
    if (rg === null) return;
    rg.font = `900 ${size}px ${font}`;
    rg.textAlign = align;
    rg.textBaseline = "middle";
    rg.fillStyle = `rgba(255,255,255,${shade})`;
    rg.fillText(text, x, y);
  };
  // Small lines use a 5x7 pixel font, as real dot-matrix displays do.
  const small = (text, x, y, align, shade = 1) => {
    if (rg === null) return;
    const chars = [...text.toUpperCase()].filter(ch => ch in PIXEL_FONT || ch === " ");
    const width = chars.length * 6 - 1;
    const left = align === "left" ? x : align === "right" ? x - width : x - width / 2;
    rg.fillStyle = `rgba(255,255,255,${shade})`;
    chars.forEach((ch, i) => {
      const rows = PIXEL_FONT[ch] ?? [];
      rows.forEach((bits, row) => [...bits].forEach((bit, col) => {
        if (bit === "1") rg.fillRect(Math.round(left) + i * 6 + col, y + row, 1, 1);
      }));
    });
  };
  const seen = new Map();
  const state = {
    key: "",
    shown: 0,
    last: 0,
    bonusAt: -1,
    flat: false
  };
  // A running mode on the bottom line: its name, how far along it is (shots
  // made of the goal) and its timer. When all three don't fit beside the
  // ball count, the name and the progress take turns.
  const modeLine = (mode, now) => {
    const name = mode.name.toUpperCase();
    const time = mode.remaining === null ? "" : ` ${Math.ceil(mode.remaining)}`;
    // The wizard mode has no goal: only its name and time.
    if (mode.goal > 1e6) return `${name}${time}`;
    const progress = `${mode.progress}/${mode.goal}${time}`;
    const full = `${name} ${progress}`;
    if (full.length <= 16) return full;
    return Math.floor(now / 2200) % 2 === 0 ? name : `SHOTS ${progress}`;
  };
  const compose = now => {
    const {
      hud,
      callouts,
      balls,
      pull = 0,
      attract = false,
      best = 0
    } = feed();
    // The attract loop, as a machine runs it between games: the name and a
    // call to play, the high score, then a saucer formation crossing.
    if (attract) {
      const cycle = now / 1000 % 12;
      if (cycle < 4) return ["CALLOUT", "WHITEWOOD", "PRESS START", ""];
      if (cycle < 8) return best > 0 ? ["CALLOUT", formatScore(best), "HIGH SCORE", ""] : ["CALLOUT", "INVASION", "DEFEND THE TOWN", ""];
      return ["SCENE", "invade", String(Math.floor((cycle - 8) * 1000 / look.frameMs) % 22)];
    }
    if (hud === null) return ["WHITEWOOD", "", "", ""];
    callouts.forEach(c => {
      if (!seen.has(c.id)) seen.set(c.id, now);
    });
    const live = callouts.filter(c => now - (seen.get(c.id) ?? now) < look.calloutMs);
    const callout = live[live.length - 1];
    if (hud.phase === "over") return ["GAME OVER", formatScore(hud.score), "", ""];
    // The bonus counted on the display, a line at a time as real machines
    // count it: each award, the multiplier, then the total, held until the
    // next ball.
    if (hud.phase === "bonus" && hud.bonus !== null) {
      if (state.bonusAt < 0) state.bonusAt = now;
      const {
        lines,
        multiplier,
        total
      } = hud.bonus;
      const steps = [...lines.filter(line => line.count > 0).map(line => [formatScore(line.value), `${strings.bonus[line.label]} ${line.count}`.toUpperCase()]), ...(multiplier > 1 ? [[`${multiplier}X`, "BONUS MULTIPLIER"]] : []), total === 0 && lines.some(line => line.count > 0) ? ["NO BONUS", "TILTED"] : [formatScore(total), "TOTAL BONUS"]];
      const at = Math.min(steps.length - 1, Math.floor((now - state.bonusAt) / look.bonusStepMs));
      return ["CALLOUT", steps[at][0], steps[at][1], ""];
    }
    state.bonusAt = -1;
    if (hud.tilted) return ["TILT", "", "", ""];
    if (callout !== undefined) {
      const value = callout.value === undefined ? "" : formatScore(callout.value);
      const text = strings.callouts[callout.key](value, callout.name ?? "");
      const [head, tail] = text.split(" · ");
      // Callouts flash: the display blinks the first half second. Big
      // moments play an effect behind the words: a burst of rays, then
      // sparkles, frame by frame.
      const age = now - (seen.get(callout.id) ?? now);
      const flash = age < 500 && Math.floor(age / 90) % 2 === 1;
      const big = BIG.has(callout.key);
      const animation = ANIMATION[callout.key];
      const frame = Math.floor(age / look.frameMs);
      // An animated callout plays its scene first; the words follow.
      if (animation !== undefined && frame < animation.intro) return ["SCENE", animation.name, String(frame)];
      return ["CALLOUT", flash ? "" : head.toUpperCase(), (tail ?? "").toUpperCase(), "", big ? "fx" : "", big ? String(Math.floor(age / 40)) : "", animation?.name === "flyby" ? String(frame) : ""];
    }
    // The score rolls up toward its value.
    const target = hud.score;
    const dt = Math.min(0.1, (now - state.last) / 1000);
    state.shown = state.shown > target ? target : Math.min(target, state.shown + Math.max(1, (target - state.shown) * dt * 9));
    // With a ball in the shooter lane: the skill shot, and while the
    // plunger is drawn, a gauge of how hard it will fire.
    const plunging = hud.phase === "plunger";
    const gauge = plunging && pull > 0.02 ? String(Math.round(pull * 20)) : "";
    const right = plunging ? gauge === "" ? "SKILL SHOT" : "PULL" : hud.tiltWarnings > 0 ? "DANGER" : hud.mode !== null ? modeLine(hud.mode, now) : hud.multiball ? `JACKPOT ${formatScore(hud.jackpot)}` : hud.multiplier > 1 ? `${hud.multiplier}X BONUS` : "";
    const ball = `BALL ${hud.ball}${hud.extraBalls > 0 ? ` +${hud.extraBalls}` : ""} OF ${balls}`;
    return ["SCORE", formatScore(Math.round(state.shown)), ball, right, gauge];
  };
  // The effect behind big callouts: rays sweeping out from the center for
  // the first frames, then a field of twinkling sparks, dim so the words
  // stay on top.
  const effect = frame => {
    if (rg === null) return;
    const cx = DOTS_X / 2;
    const cy = DOTS_Y / 2;
    if (frame < 14) {
      const reach = frame / 14 * DOTS_X * 0.7;
      rg.strokeStyle = "rgba(255,255,255,0.45)";
      rg.lineWidth = 1;
      Array.from({
        length: 16
      }).forEach((_, i) => {
        const a = i / 16 * Math.PI * 2 + frame * 0.05;
        rg.beginPath();
        rg.moveTo(cx + Math.cos(a) * reach * 0.4, cy + Math.sin(a) * reach * 0.2);
        rg.lineTo(cx + Math.cos(a) * reach, cy + Math.sin(a) * reach * 0.5);
        rg.stroke();
      });
      return;
    }
    let n = frame * 7919;
    for (let i = 0; i < 26; i += 1) {
      n = n * 1664525 + 1013904223 >>> 0;
      const x = n % DOTS_X;
      n = n * 1664525 + 1013904223 >>> 0;
      const y = n % DOTS_Y;
      rg.fillStyle = `rgba(255,255,255,${0.25 + n % 3 * 0.12})`;
      rg.fillRect(x, y, 1, 1);
    }
  };
  // Pixel sprites for the animated callouts.
  const saucer = (x, y, frame, shade = 1) => {
    if (rg === null) return;
    SAUCER.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === " ") return;
      // The running lights blink in turn.
      const lit = ch === "o" ? (c + frame) % 4 < 2 : true;
      if (!lit) return;
      rg.fillStyle = `rgba(255,255,255,${ch === "o" ? shade : shade * 0.75})`;
      rg.fillRect(Math.round(x) + c, Math.round(y) + r, 1, 1);
    }));
  };
  const ballSprite = (x, y) => {
    if (rg === null) return;
    rg.fillStyle = "#fff";
    rg.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 5);
    rg.fillRect(Math.round(x) - 2, Math.round(y) - 1, 5, 3);
  };
  const scene = (name, frame) => {
    if (rg === null) return;
    const w = SAUCER[0].length;
    if (name === "load") {
      // The launcher in side view: a ball rolls in from the left, is hoisted
      // into the ammo tray in front of the mount, and the missiles rear up.
      rg.fillStyle = "rgba(255,255,255,0.75)";
      rg.fillRect(93, 26, 28, 3);
      rg.fillRect(104, 21, 6, 5);
      rg.fillStyle = "rgba(255,255,255,0.5)";
      rg.fillRect(78, 31, 46, 1);
      // The tray: an open box on a post, in front of the mount.
      rg.fillRect(81, 19, 1, 6);
      rg.fillRect(90, 19, 1, 6);
      rg.fillRect(81, 24, 10, 1);
      rg.fillRect(85, 25, 2, 6);
      // Two missiles on their rails, rearing up as it arms.
      const raise = Math.max(0, Math.min(1, (frame - 16) / 6));
      const a = 0.5 + raise * 0.45;
      const [dx, dy] = [Math.cos(a), -Math.sin(a)];
      rg.strokeStyle = "#fff";
      rg.lineWidth = 2;
      [-2, 2].forEach(off => {
        const sx = 107 + off * Math.sin(a);
        const sy = 21 + off * Math.cos(a);
        rg.beginPath();
        rg.moveTo(sx, sy);
        rg.lineTo(sx + dx * 22, sy + dy * 22);
        rg.stroke();
      });
      // The ball: rolls in along the floor, is hoisted up, and drops into
      // the tray.
      if (frame < 10) ballSprite(-3 + frame / 10 * 81, 28);else if (frame < 14) ballSprite(78, 28 - (frame - 10) / 4 * 12);else if (frame < 16) ballSprite(78 + (frame - 13) / 3 * 8, 16 + (frame - 13) / 3 * 5);else ballSprite(86, 21);
      // The tray lamp blinks once it is loaded.
      if (frame >= 16 && frame % 4 < 2) {
        rg.fillStyle = "#fff";
        rg.fillRect(78, 19, 2, 2);
      }
      return;
    }
    if (name === "invade") {
      // Three saucers sweep across in a vee, lights blinking.
      const run = frame / 20;
      [[0, 4], [-20, 13], [-20, -5]].forEach(([lag, dy], i) => saucer(-w + run * (DOTS_X + w * 3) + lag, 9 + dy + Math.round(Math.sin(frame * 0.6 + i) * 1.5), frame + i));
    }
  };
  const draw = rows => {
    if (rg === null || dg === null) return;
    rg.fillStyle = "#000";
    rg.fillRect(0, 0, DOTS_X, DOTS_Y);
    const [kind, a, b, c, fx, frame, flyby] = rows;
    if (fx === "fx") effect(Number(frame));
    // A lone saucer drifts by behind the words, dim.
    if (flyby !== undefined && flyby !== "") {
      const f = Number(flyby);
      saucer(-SAUCER[0].length + f * 3 % (DOTS_X + 26), 1 + Math.round(Math.sin(f * 0.4)), f, 0.4);
    }
    if (kind === "SCENE") scene(a, Number(b));
    if (kind === "SCORE") {
      line(a, DOTS_X / 2, 12, fit(a, 26, 124), "center");
      // 21 small characters fit across; with something on the right the
      // ball count shortens, and the right side is cut to what remains.
      const left = c === "" ? b : b.replace(/^BALL (\S+)(.*) OF (\d+)$/, "B$1$2/$3");
      const room = Math.max(0, 21 - left.length - 1);
      small(left, 1, 25, "left", 0.7);
      const pullSteps = rows[4] === undefined || rows[4] === "" ? 0 : Number(rows[4]);
      if (pullSteps > 0) {
        // The gauge: twenty cells, lit as far as the plunger is drawn.
        small("PULL", DOTS_X - 44, 25, "right", 0.7);
        for (let k = 0; k < 20; k += 1) {
          rg.fillStyle = `rgba(255,255,255,${k < pullSteps ? 0.9 : 0.18})`;
          rg.fillRect(DOTS_X - 41 + k * 2, 25, 1, 7);
        }
      } else small(c.slice(0, room), DOTS_X - 1, 25, "right", 0.7);
    } else if (kind === "CALLOUT") {
      const big = b === "" ? 18 : 14;
      line(a, DOTS_X / 2, b === "" ? 16 : 11, fit(a, big, 124), "center");
      if (b !== "") small(b, DOTS_X / 2, 24, "center", 0.85);
    } else if (kind !== "SCENE") {
      line(kind, DOTS_X / 2, a === "" ? 16 : 11, fit(kind, 20, 124), "center");
      if (a !== "") small(a, DOTS_X / 2, 24, "center", 0.8);
    }
    // Each raster pixel becomes a dot in one of four brightnesses.
    if (litImage === undefined || dg === null) return;
    const pixels = rg.getImageData(0, 0, DOTS_X, DOTS_Y).data;
    const shades = state.flat ? FLAT_SHADES : SHADES;
    for (let k = 0; k < DOTS_X * DOTS_Y; k += 1) {
      const [r, gr, b] = shades[Math.round(pixels[k * 4] / 255 * 3)];
      litImage.data[k * 4] = r;
      litImage.data[k * 4 + 1] = gr;
      litImage.data[k * 4 + 2] = b;
      litImage.data[k * 4 + 3] = 255;
    }
    dg.putImageData(litImage, 0, 0);
    source.update();
  };
  return {
    sync: now => {
      if (now - state.last < look.frameMs) return;
      const rows = compose(now);
      state.last = now;
      if (rows === null) return;
      state.flat = feed().bloom === false;
      const key = `${rows.join("|")}|${state.flat}`;
      if (key === state.key) return;
      state.key = key;
      draw(rows);
    },
    destroy: () => owned.forEach(item => item.destroy())
  };
};