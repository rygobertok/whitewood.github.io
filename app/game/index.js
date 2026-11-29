/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: creates the game on a host element for one table and its rules,
// and exports the only commands the views use: pause, resume, restart, press, destroy.
import { installTestHook } from "./testHook.js";
import { config } from "../config.js";
import { useGame } from "../state.js";
import { createAudio } from "./audio.js";
import { createDevice, reduceMotion } from "./device.js";
import { createShake } from "./shake.js";
import { bindingsFor, createInput } from "./input.js";
import { resolveRender, tierFor } from "./quality.js";
import { createLoop } from "./loop.js";
import { createTableView } from "./render/table.js";
import { createEngine } from "./rules/engine.js";
import { createStage } from "./stage.js";
import { createTableSim } from "./table.js";
import { autoLaunchStep, createMachine, restingInLane } from "./machine.js";
const sameHud = (a, b) => a !== null && a.phase === b.phase && a.score === b.score && a.ball === b.ball && a.multiplier === b.multiplier && a.multiball === b.multiball && a.extraBalls === b.extraBalls && a.tiltWarnings === b.tiltWarnings && a.tilted === b.tilted && a.bonus === b.bonus && JSON.stringify(a.mode) === JSON.stringify(b.mode);
export const startGame = async (host, table, rules,
// Attract mode: the table stands lit with no ball until `begin`, as a
// machine does between games.
options = {}) => {
  const store = useGame.getState;
  const attract = {
    on: options.attract === true
  };
  const settings = () => store().saved.settings;
  const stage = await createStage(host, table, settings(), resolveRender(settings(), tierFor(settings())));
  const device = createDevice(stage, settings, tier => store().setSettings({
    autoTier: tier
  }), stats => store().setStats(stats));
  const volume = value => (value / 100) ** 2;
  const shake = createShake();
  const shaking = () => settings().screenShake && !reduceMotion(settings());
  const shakeFor = {
    jackpot: "jackpot",
    superJackpot: "superJackpot",
    multiball: "multiball",
    tiltWarning: "tiltWarning",
    tilt: "tilt",
    extraBall: "knocker",
    shootAgain: "knocker"
  };
  const audio = createAudio(volume(settings().effectsVolume), settings().soundStage, table);
  // Where each side's flipper sounds come from: its main flipper's pivot.
  const flipperAt = side => {
    const spec = table.flippers.find(f => f.side === side);
    return {
      x: spec?.pivot[0] ?? 0,
      y: 0.02,
      z: spec?.pivot[1] ?? 0
    };
  };
  const unsubscribe = useGame.subscribe((next, previous) => {
    const a = next.saved.settings;
    const b = previous.saved.settings;
    if (a === b) return;
    device.update(a, b);
    if (a.effectsVolume !== b.effectsVolume) audio.volume(volume(a.effectsVolume));
    if (a.soundStage !== b.soundStage) audio.stage(a.soundStage);
  });
  // Mechanisms are heard when their state changes: the up-kicker lifting a
  // ball, the crucible starting to tip, the door, and ball-search kicks.
  const heard = {
    sim: null,
    incoming: 0,
    tipping: false,
    doors: [],
    searches: 0
  };
  const listen = sim => {
    if (heard.sim !== sim) {
      heard.sim = sim;
      heard.incoming = 0;
      heard.tipping = false;
      heard.doors = sim.doors.map(d => d.open);
      heard.searches = sim.searches.length;
    }
    const crucible = sim.crucible;
    if (crucible !== undefined) {
      const [cx, cz] = crucible.spec.center;
      const at = {
        x: cx,
        y: crucible.spec.floor,
        z: cz
      };
      if (crucible.incoming.length > heard.incoming) audio.mechanism("lift", at);
      heard.incoming = crucible.incoming.length;
      const tipping = crucible.tilt > 0.02;
      if (tipping && !heard.tipping) audio.mechanism("tip", at);
      heard.tipping = tipping;
    }
    sim.doors.forEach((door, i) => {
      if (door.open !== heard.doors[i]) audio.mechanism("door", {
        x: door.spec.center[0],
        y: 0.02,
        z: door.spec.center[1]
      });
      heard.doors[i] = door.open;
    });
    sim.searches.slice(heard.searches).forEach(s => audio.mechanism("search", {
      x: s.x,
      y: s.y,
      z: s.z
    }));
    heard.searches = sim.searches.length;
  };
  const plunger = {
    pulling: false,
    held: 0,
    drag: 0
  };
  // Hit pause: the table holds still for an instant on a big moment, the way
  // a hit lands in a fighting game; rendering, lights and sound carry on.
  const freeze = {
    left: 0
  };
  const flush = {
    wait: 0
  };
  // -------------------------------------------------------------------------
  // The machine the rules command
  // -------------------------------------------------------------------------
  const open = (start = true) => {
    const sim = createTableSim(table);
    const holder = {
      current: null
    };
    const engine = createEngine(rules, createMachine(sim, () => holder.current), {
      ballsPerGame: settings().ballsPerGame,
      ballSave: config.ballSaveSeconds[settings().ballSave],
      seed: config.seed,
      topLanes: table.rollovers.filter(r => r.group === "top-lane").length,
      tiltScale: config.tiltScale[settings().tilt]
    });
    const session = {
      sim,
      view: createTableView(stage.table, sim, () => engine.lamps(), () => engine.hud(), rules, () => ({
        hud: engine.hud(),
        callouts: store().callouts,
        balls: settings().ballsPerGame,
        pull: sim.plunger.pull,
        attract: attract.on,
        bloom: stage.bloom(),
        best: Math.max(0, ...Object.values(store().saved.highScores).map(list => list[0]?.score ?? 0))
      }), (kind, at) => audio.effect(kind, at)),
      engine,
      launches: 0,
      tilted: false
    };
    holder.current = session;
    if (start) engine.startGame();
    return session;
  };
  const game = {
    session: open(!attract.on)
  };
  const onEvent = session => event => {
    if (event.kind === "bumper" || event.kind === "sling" || event.kind === "kickback") device.vibrate("kick");
    audio.event(event);
    session.view.hit(event.kind, event.id, event.ball.body.translation());
    if (event.kind === "bumper" || event.kind === "sling" || event.kind === "kickback") shake.add(event.kind);
    session.engine.onEvent(event);
  };
  // -------------------------------------------------------------------------
  // Plunger and auto-launch
  // -------------------------------------------------------------------------
  const pullAmount = () => Math.min(1, Math.max(plunger.held / config.plunger.pullTime, plunger.drag / config.plunger.dragFraction));
  const release = () => {
    const {
      sim,
      engine
    } = game.session;
    const ball = restingInLane(sim);
    const pull = sim.plunger.pull;
    plunger.pulling = false;
    plunger.held = 0;
    plunger.drag = 0;
    const {
      minSpeed,
      maxSpeed
    } = config.plunger;
    sim.plunger.release(minSpeed + (maxSpeed - minSpeed) * pull);
    if (ball === undefined || pull <= 0.01) return;
    audio.plunger(pull);
    engine.onPlunge();
  };
  const autoLaunch = session => {
    if (autoLaunchStep(session.sim, session) !== undefined) audio.plunger(1);
  };
  // -------------------------------------------------------------------------
  // Loop
  // -------------------------------------------------------------------------
  const publish = dt => {
    if (attract.on) return;
    const {
      engine
    } = game.session;
    const callouts = engine.takeCallouts();
    if (callouts.some(c => c.key === "tilt" || c.key === "tiltWarning")) device.vibrate("tilt");
    callouts.forEach(c => {
      audio.callout(c.key);
      game.session.view.flash(c.key);
      const kind = shakeFor[c.key];
      if (kind !== undefined) shake.add(kind);
      const hold = config.hitPause[c.key];
      if (hold !== undefined) freeze.left = Math.max(freeze.left, hold);
    });
    store().announce(callouts);
    flush.wait -= dt;
    const hud = engine.hud();
    if (flush.wait > 0 && hud.phase === store().hud?.phase) return;
    flush.wait = config.hudInterval;
    if (!sameHud(store().hud, hud)) store().setHud(hud);
    if (hud.phase === "over" && store().phase === "playing") store().finish(hud.score);
  };
  const loop = createLoop(stage.app.ticker, () => {
    // In attract mode the table runs with no ball: its toys and lamps keep
    // time and the flippers answer, but the rules wait for a game.
    if (attract.on) {
      game.session.sim.step(() => undefined);
      return;
    }
    if (store().phase !== "playing") return;
    if (freeze.left > 0) {
      freeze.left -= config.physics.step;
      return;
    }
    const session = game.session;
    if (plunger.pulling) {
      plunger.held += config.physics.step;
      session.sim.plunger.aim(pullAmount());
    }
    autoLaunch(session);
    session.sim.step(onEvent(session));
    session.engine.tick(config.physics.step);
    if (store().phase === "over") loop.pause();
  }, alpha => {
    device.frame(stage.app.ticker.deltaMS);
    const offset = shake.sample(store().phase === "playing" ? stage.app.ticker.deltaMS / 1000 : 0);
    stage.shake(shaking() ? offset : {
      x: 0,
      y: 0,
      z: 0
    });
    game.session.view.sync(alpha);
    listen(game.session.sim);
    audio.roll(store().phase === "playing" ? game.session.sim.balls : []);
    publish(stage.app.ticker.deltaMS / 1000);
  });
  const pause = () => {
    if (store().phase !== "playing") return;
    loop.pause();
    audio.pause(true);
    store().setPhase("paused");
  };
  const resume = () => {
    if (store().phase !== "paused") return;
    store().setPhase("playing");
    audio.pause(false);
    loop.resume();
  };
  // -------------------------------------------------------------------------
  // Input
  // -------------------------------------------------------------------------
  const nudge = (x, z) => {
    const {
      sim,
      engine
    } = game.session;
    if (!engine.onNudge()) return;
    shake.nudge(-x, -z);
    sim.balls.filter(ball => !ball.body.isKinematic()).forEach(ball => {
      const v = ball.body.linvel();
      ball.body.setLinvel({
        x: v.x + x * config.nudge.speed,
        y: v.y,
        z: v.z + z * config.nudge.speed
      }, true);
    });
  };
  const plungerSide = () => settings().touchLayout === "left-handed" ? "leftFlipper" : "rightFlipper";
  const input = createInput(host, action => bindingsFor(settings(), action), {
    onFirstGesture: () => audio.unlock(),
    onDrag: (action, fraction) => {
      if (action === plungerSide() && plunger.pulling) plunger.drag = fraction;
    },
    onSwipe: (x, y) => nudge(x, y * (config.nudge.upward / config.nudge.speed)),
    onPress: action => {
      const {
        sim,
        engine,
        tilted
      } = game.session;
      if (attract.on) {
        // Start, as on a real machine, with the plunger or launch button;
        // the flippers flip for fun.
        if (action === "plunger") {
          begin();
          return;
        }
        if (action === "leftFlipper" || action === "rightFlipper") {
          const side = action === "leftFlipper" ? "left" : "right";
          sim.hold(side, true);
          audio.flipper(true, flipperAt(side));
        }
        return;
      }
      if (action === "pause") {
        if (store().phase === "playing") pause();else resume();
        return;
      }
      if (action === "nudgeLeft") nudge(-1, 0);
      if (action === "nudgeRight") nudge(1, 0);
      if (action === "nudgeUp") nudge(0, -config.nudge.upward / config.nudge.speed);
      if (tilted) return;
      if (action === "leftFlipper" || action === "rightFlipper") {
        const side = action === "leftFlipper" ? "left" : "right";
        sim.hold(side, true);
        engine.onFlipper(side);
        device.vibrate("flip");
        audio.flipper(true, flipperAt(side));
      }
      if (action === "plunger" || action === plungerSide() && restingInLane(sim) !== undefined) plunger.pulling = true;
    },
    onRelease: action => {
      const {
        sim,
        tilted
      } = game.session;
      if ((action === "leftFlipper" || action === "rightFlipper") && !tilted) audio.flipper(false, flipperAt(action === "leftFlipper" ? "left" : "right"));
      if (action === "leftFlipper") sim.hold("left", false);
      if (action === "rightFlipper") sim.hold("right", false);
      if ((action === "plunger" || action === plungerSide()) && plunger.pulling) release();
    }
  });
  const onVisibility = () => {
    if (document.hidden) pause();
  };
  document.addEventListener("visibilitychange", onVisibility);
  const close = () => {
    game.session.view.destroy();
    game.session.sim.destroy();
  };
  // Starts a game: from attract mode, a fresh table with a ball served.
  function begin() {
    stage.setShowcase(false);
    close();
    store().reset();
    attract.on = false;
    game.session = open(true);
    store().setPhase("playing");
    loop.resume();
  }
  store().reset();
  stage.setShowcase(attract.on);
  if (!attract.on) store().setPhase("playing");
  const removeTestHook = installTestHook(() => game.session.sim, key => game.session.view.flash(key), (kind, id, group) => {
    const {
      sim,
      engine
    } = game.session;
    const ball = sim.balls[0];
    if (ball === undefined || kind === "drain") return;
    engine.onEvent({
      kind,
      id,
      group,
      ball,
      speed: 2
    });
    // Show the hit as the table would (the light pulse at the part).
    const part = sim.table.bumpers.find(b => b.id === id)?.center ?? sim.table.standups.find(t => t.id === id)?.center ?? sim.table.rollovers.find(r => r.id === id)?.center;
    game.session.view.hit(kind, id, part === undefined ? ball.body.translation() : {
      x: part[0],
      y: 0,
      z: part[1]
    });
  });
  return {
    begin,
    quit: () => {
      stage.setShowcase(true);
      close();
      store().reset();
      attract.on = true;
      game.session = open(false);
      loop.resume();
    },
    pause,
    resume,
    restart: () => {
      close();
      store().reset();
      game.session = open();
      store().setPhase("playing");
      loop.resume();
    },
    press: input.set,
    cheat: kind => game.session.engine.cheat(kind),
    destroy: () => {
      removeTestHook();
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribe();
      audio.destroy();
      input.destroy();
      loop.destroy();
      close();
      stage.destroy();
      store().reset();
    }
  };
};