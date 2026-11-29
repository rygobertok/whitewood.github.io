/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the apron, the raised sheet-metal shell across the foot of
// the playfield. It stops short of the flippers with a notch between them
// for the drain, stands on a front lip tall enough for a draining ball to
// roll under, and carries the score card and instruction card printed on its
// gunmetal top. Purely visual: the ball never touches it.
import { Container3D, CubeGeometry, Material3D, Mesh3D } from "@pixi/3d";
import { CanvasSource, Texture } from "pixi.js";
import { config } from "../../config.js";
import { tokens } from "../../tokens.js";
import { printedSheet } from "./geometry.js";
export const createApron = (root, rules, shooterWall, foot) => {
  const look = config.apron;
  const owned = [];
  const keep = item => {
    owned.push(item);
    return item;
  };
  const [left, right] = [look.left, shooterWall];
  const [notchLeft, notchRight] = look.notch;
  const front = look.front;
  const bounds = [left, front, right, foot];
  // The top, in three flat pieces around the notch, sharing one print, laid
  // on once the display font has loaded so the cards print in it.
  const state = {
    alive: true
  };
  owned.push({
    destroy: () => state.alive = false
  });
  const pieces = [[[left, front], [notchLeft, front], [notchLeft, foot], [left, foot]], [[notchRight, front], [right, front], [right, foot], [notchRight, foot]], [[notchLeft, look.notchDepth], [notchRight, look.notchDepth], [notchRight, foot], [notchLeft, foot]]];
  void document.fonts.load(`900 64px ${tokens.art.font}`).catch(() => undefined).then(() => {
    if (!state.alive) return;
    const texture = keep(printApron(rules, bounds));
    const top = keep(new Material3D({
      baseColor: 0xffffff,
      baseColorTexture: texture,
      roughness: 0.42,
      metallic: 0.55
    }));
    pieces.forEach(outline => root.addChild(new Mesh3D({
      geometry: keep(printedSheet(outline, look.height, bounds)),
      material: top,
      castShadow: false
    })));
  });
  // The front lip: a folded edge along the front and around the notch.
  const lip = keep(new Material3D({
    ...tokens.castIron,
    baseColor: 0x24262a,
    metallic: 0.7
  }));
  const box = keep(new CubeGeometry({
    width: 1,
    height: 1,
    depth: 1
  }));
  const edge = (a, b) => {
    const mesh = new Mesh3D({
      geometry: box,
      material: lip,
      castShadow: false
    });
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    mesh.position.set((a[0] + b[0]) / 2, look.height - look.lip / 2, (a[1] + b[1]) / 2);
    mesh.scale.set(Math.hypot(dx, dz) + 0.002, look.lip, 0.0016);
    mesh.rotation.y = -Math.atan2(dz, dx);
    root.addChild(mesh);
  };
  edge([left, front], [notchLeft, front]);
  edge([notchLeft, front], [notchLeft, look.notchDepth]);
  edge([notchLeft, look.notchDepth], [notchRight, look.notchDepth]);
  edge([notchRight, look.notchDepth], [notchRight, front]);
  edge([notchRight, front], [right, front]);
  return {
    destroy: () => owned.forEach(item => item.destroy())
  };
};
// The apron's print: brushed gunmetal, a cream score card on the left and
// an instruction card on the right, black keylines and rivets.
const printApron = (rules, [x0, z0, x1, z1]) => {
  const art = tokens.art;
  const px = 2400;
  const width = Math.round((x1 - x0) * px);
  const height = Math.round((z1 - z0) * px);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (g === null) return Texture.WHITE;
  const at = x => (x - x0) * px;
  const metal = g.createLinearGradient(0, 0, 0, height);
  metal.addColorStop(0, "#5a5f66");
  metal.addColorStop(0.5, "#3b3f45");
  metal.addColorStop(1, "#24272b");
  g.fillStyle = metal;
  g.fillRect(0, 0, width, height);
  // Brushed grain.
  Array.from({
    length: 160
  }).forEach((_, i) => {
    const y = i / 160 * height;
    g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * (i * 37 % 7) / 7})`;
    g.fillRect(0, y, width, 1);
  });
  const card = (cx0, cx1, title, lines) => {
    const left = at(cx0);
    const w = at(cx1) - left;
    const top = height * 0.03;
    const h = height * 0.44;
    g.fillStyle = "#f2ead6";
    g.fillRect(left, top, w, h);
    g.lineWidth = height * 0.018;
    g.strokeStyle = "#0b0b0c";
    g.strokeRect(left, top, w, h);
    g.fillStyle = "#b8251a";
    g.fillRect(left, top, w, h * 0.42);
    g.fillStyle = "#fff4df";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 ${h * 0.3}px ${art.font}`;
    g.fillText(title, left + w / 2, top + h * 0.22);
    g.fillStyle = "#1a1410";
    g.font = `800 ${h * 0.3}px ${art.font}`;
    lines.forEach((line, i) => g.fillText(line, left + w / 2, top + h * (0.71 + i * 0.3), w * 0.92));
  };
  card(-0.235, -0.075, "WHITEWOOD", [`JACKPOT ${rules.multiball.jackpot.toLocaleString("en-US")}`]);
  card(0.03, 0.2, "HOW TO PLAY", [`HIT THE DOOR TO LIGHT LOCK`]);
  // Rivets along the front and back edges.
  const rivet = (x, y) => {
    g.beginPath();
    g.arc(x, y, height * 0.03, 0, Math.PI * 2);
    g.fillStyle = "#7a8088";
    g.fill();
    g.lineWidth = height * 0.008;
    g.strokeStyle = "#111";
    g.stroke();
  };
  Array.from({
    length: 14
  }).forEach((_, i) => {
    const x = width * (i + 0.5) / 14;
    rivet(x, height * 0.6);
  });
  g.lineWidth = height * 0.02;
  g.strokeStyle = "#0b0b0c";
  g.strokeRect(0, 0, width, height);
  return new Texture({
    source: new CanvasSource({
      resource: canvas,
      autoGenerateMipmaps: true,
      scaleMode: "linear",
      maxAnisotropy: 4
    })
  });
};