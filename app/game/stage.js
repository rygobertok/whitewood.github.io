/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the Pixi application and 3D view, the cabinet lighting, the
// player's camera refit on every resize, and the render profile applied live from settings.
// The canvas spans only the width the cabinet needs, centered in the host, so
// full-sharpness rendering pays for no transparent pixels beside it.
import { Application } from "pixi.js";
import { Container3D, DirectionalLight, View3D } from "@pixi/3d";
import { BloomEffect, FxaaEffect } from "@pixi/3d/extras";
import { createEnvironment } from "./render/environment.js";
import { config } from "../config.js";
import { tokens } from "../tokens.js";
const fitCamera = (view, table, aspect, camera,
// The whole head in frame: the showcase on a tall screen.
showcase = false,
// A wide screen: the frame ends at the lockdown bar.
wide = false) => {
  const pitch = table.pitchDegrees * Math.PI / 180;
  const {
    fov,
    elevationDegrees,
    aim,
    margin
  } = config.cameras[camera];
  const lift = (z, y) => ({
    x: 0,
    y: y * Math.cos(pitch) - z * Math.sin(pitch),
    z: y * Math.sin(pitch) + z * Math.cos(pitch)
  });
  const halfW = table.width / 2;
  const halfL = table.length / 2;
  // The point the camera looks at: tried along the table's centerline,
  // starting from the view's own aim, so the frame is used top to bottom.
  const targetAt = a => lift(halfL * a, 0);
  const elevation = elevationDegrees * Math.PI / 180;
  const back = {
    x: 0,
    y: Math.sin(elevation),
    z: Math.cos(elevation)
  };
  const tanV = Math.tan(fov / 2 * Math.PI / 180) * (1 - margin);
  const tanH = tanV * aspect;
  const {
    back: rear,
    front
  } = wide ? config.cameraReachWide : config.cameraReach;
  // The backbox stands at the back: its display stays in frame. In the
  // showcase on a tall screen, the whole head and its backglass do too.
  const head = showcase ? config.backbox.height + 0.01 : config.backbox.panel / 2 + config.backbox.display[1] / 2 + 0.03;
  const backEdge = -halfL;
  const lean = pitch + config.backbox.lean * Math.PI / 180;
  const headTop = {
    z: backEdge - head * Math.sin(lean),
    y: config.cabinet.headBase + head * Math.cos(lean)
  };
  const knob = {
    r: tokens.plungerKnob.radius,
    // Its far side at rest: the front wall, the exposed shaft, the
    // ferrule, the neck and the ball. Pulled, it may run off the bottom
    // edge for the moment of the pull (Cliff's call: the table keeps its
    // size).
    z: halfL + (table.walls[0]?.thickness ?? 0.02) + config.plungerLook.exposed + config.plungerLook.ferruleLength + 0.004 + tokens.plungerKnob.radius * 2
  };
  const corners = [
  // The back at glass height (the arch and the corner toys stand tall);
  // the front only to the lockdown bar, since from the player's side the
  // glass above it projects below the cabinet and would waste the frame.
  ...[[-halfL - rear, table.glassHeight], [halfL + front, config.cameraFrontHeight]].flatMap(([z, top]) => [0, top].flatMap(y => [-halfW, halfW].map(x => ({
    ...lift(z, y),
    x
  })))), ...[-halfW, halfW].map(x => ({
    ...lift(headTop.z, headTop.y),
    x
  })),
  // The plunger knob, out in front of the cabinet at the shooter lane:
  // the player's hand is on it every ball, so it is always in frame.
  ...[knob.r * 2, 0].map(y => ({
    ...lift(knob.z, config.ball.radius - knob.r + y),
    x: table.launch[0]
  })),
  // The showcase shows the cabinet's front down past the coin door, which
  // leaves room under the playfield for the title's buttons.
  ...(showcase ? [-halfW, halfW].map(x => ({
    ...lift(halfL + config.cameraReach.front, -config.cameraShowcaseDrop),
    x
  })) : [])];
  const forward = {
    x: 0,
    y: -back.y,
    z: -back.z
  };
  const up = {
    x: 0,
    y: back.z,
    z: -back.y
  };
  const fits = (d, target) => corners.every(c => {
    const rel = {
      x: c.x - target.x,
      y: c.y - (target.y + back.y * d),
      z: c.z - (target.z + back.z * d)
    };
    const depth = rel.y * forward.y + rel.z * forward.z;
    const vertical = rel.y * up.y + rel.z * up.z;
    return depth > 0 && Math.abs(vertical) <= depth * tanV && Math.abs(rel.x) <= depth * tanH;
  });
  const search = (lo, hi, i, target) => i === 0 ? hi : fits((lo + hi) / 2, target) ? search(lo, (lo + hi) / 2, i - 1, target) : search((lo + hi) / 2, hi, i - 1, target);
  // The closest camera that fits everything, over aims around the view's.
  const best = Array.from({
    length: 41
  }, (_, k) => aim - 0.4 + k * 0.02).map(a => {
    const target = targetAt(a);
    return {
      target,
      distance: search(0.2, 8, 30, target)
    };
  }).reduce((p, q) => q.distance < p.distance - 1e-4 ? q : p);
  const {
    target,
    distance
  } = best;
  view.camera.fov = fov;
  view.camera.near = 0.05;
  view.camera.far = 20;
  view.camera.position.set(target.x, target.y + back.y * distance, target.z + back.z * distance);
  view.camera.lookAt(target);
  // The aspect the cabinet needs at this distance: wider shows only room.
  return Math.max(...corners.map(c => {
    const rel = {
      x: c.x - target.x,
      y: c.y - (target.y + back.y * distance),
      z: c.z - (target.z + back.z * distance)
    };
    const depth = rel.y * forward.y + rel.z * forward.z;
    return Math.abs(rel.x) / (depth * tanV);
  }));
};
export const createStage = async (host, table, settings, render) => {
  const app = new Application();
  await app.init({
    preference: "webgl",
    width: Math.max(1, host.clientWidth),
    height: Math.max(1, host.clientHeight),
    resolution: render.resolution,
    autoDensity: true,
    antialias: false,
    // See-through: the backdrop display behind the canvas is the room. The
    // clear is black: the page composites the canvas premultiplied, so any
    // color at zero alpha still adds light, a flat band over the room.
    background: 0x000000,
    backgroundAlpha: 0,
    powerPreference: settings.gpu === "default" ? undefined : settings.gpu
  });
  app.canvas.style.position = "absolute";
  app.canvas.style.insetBlockStart = "0";
  host.appendChild(app.canvas);
  const fxaa = new FxaaEffect();
  const bloom = new BloomEffect(config.bloom);
  const hemisphere = {
    skyColor: tokens.light.sky,
    groundColor: tokens.light.ground,
    intensity: tokens.light.environment
  };
  const room = {
    cube: null
  };
  const passesFor = next => [...(next.bloom ? [bloom] : []), ...(next.antialias ? [fxaa] : [])];
  const view = new View3D({
    autoResize: true,
    background: null,
    shadowQuality: "high",
    shadowFilter: "pcf",
    toneMapping: "aces",
    environment: hemisphere,
    passes: passesFor(render)
  });
  view.exposure = tokens.light.exposure;
  app.stage.addChild(view);
  const root = new Container3D();
  root.rotation.x = table.pitchDegrees * Math.PI / 180;
  view.root.addChild(root);
  const key = new DirectionalLight({
    color: tokens.light.key,
    intensity: tokens.light.keyIntensity,
    castShadow: true
  });
  // The machine's main light hangs under the backbox at the far end and
  // shines down the playfield, so every part throws its shadow toward the
  // player, as on a real machine.
  key.position.set(...tokens.light.keyFrom);
  view.root.addChild(key);
  key.lookAt({
    x: 0,
    y: 0,
    z: 0
  });
  const camera = {
    current: settings.camera
  };
  const showcase = {
    on: false
  };
  // Size the canvas to the cabinet: fit by height alone to learn the width
  // the cabinet needs, then render only that (plus a margin for glow), never
  // wider than the host.
  const fit = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const wide = width / height >= config.wideAspect;
    const need = fitCamera(view, table, 100, camera.current, false, wide);
    const span = Math.min(width, Math.ceil(height * need * config.stageSpread));
    if (app.screen.width !== span || app.screen.height !== height) app.renderer.resize(span, height);
    app.canvas.style.insetInlineStart = `${(width - span) / 2}px`;
    // The showcase frames the whole head only on a tall screen; the
    // canvas itself is always narrow, so the screen decides.
    fitCamera(view, table, span / height, camera.current, showcase.on && width < height, wide);
  };
  fit();
  const watch = new ResizeObserver(fit);
  watch.observe(host);
  const current = {
    render
  };
  const applyRender = next => {
    current.render = next;
    if (app.renderer.resolution !== next.resolution) app.renderer.resize(app.screen.width, app.screen.height, next.resolution);
    view.passes = passesFor(next);
    if (next.reflections) {
      room.cube = room.cube ?? createEnvironment();
      if (view.environment !== room.cube) view.environment = room.cube;
    } else if (view.environment !== null && room.cube !== null) {
      view.environment = hemisphere;
    }
    key.castShadow = next.shadows !== "off";
    view.shadowQuality = next.shadows === "high" ? "high" : "medium";
    app.ticker.maxFPS = next.maxFps;
  };
  applyRender(render);
  return {
    app,
    view,
    table: root,
    setCamera: next => {
      camera.current = next;
      fit();
    },
    setShowcase: on => {
      if (showcase.on === on) return;
      showcase.on = on;
      fit();
    },
    applyRender,
    bloom: () => current.render.bloom,
    shake: offset => root.position.set(offset.x, offset.y, offset.z),
    destroy: () => {
      watch.disconnect();
      fxaa.destroy();
      bloom.destroy();
      room.cube?.destroy(true);
      app.destroy({
        removeView: true
      }, {
        children: true
      });
    }
  };
};