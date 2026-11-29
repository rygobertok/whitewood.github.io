/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { seededRandom } from "../../lib/utils.js";
export const cheats = ["multiball", "jackpot", "superJackpot", "lock", "mode", "modeComplete", "wizard", "extraBall", "bonusX", "skillShot", "points", "ballSave"];
const wizardMode = rules => ({
  id: rules.wizard.id,
  name: rules.wizard.name,
  kind: "timed",
  seconds: rules.wizard.seconds,
  shots: rules.wizard.shots,
  goal: Number.MAX_SAFE_INTEGER,
  perShot: rules.wizard.perShot,
  complete: 0,
  distinct: false
});
export const createEngine = (rules, machine, options) => {
  const random = seededRandom(options.seed);
  const fresh = () => ({
    phase: "plunger",
    time: 0,
    score: 0,
    ball: 1,
    extraBalls: 0,
    multiplier: 1,
    lanes: Array.from({
      length: options.topLanes
    }, () => false),
    skillLane: 0,
    skillUntil: -1,
    ballSaveUntil: -1,
    kickbackLit: true,
    standups: new Set(),
    sets: 0,
    doorHits: 0,
    extraBallLit: false,
    lockLit: false,
    locks: 0,
    multiball: false,
    jackpots: 0,
    jackpot: rules.multiball.jackpot,
    superLit: false,
    rampsToMode: rules.modeLight.ramps,
    modeLit: false,
    played: new Set(),
    wizardLit: false,
    mode: null,
    lastMajor: -Infinity,
    lastOrbit: -Infinity,
    tally: {
      targets: 0,
      ramps: 0,
      orbits: 0,
      spins: 0
    },
    meter: 0,
    warnings: 0,
    tilted: false,
    bonusTimer: 0,
    bonus: null
  });
  const s = fresh();
  const callouts = [];
  const say = (key, extra = {}) => callouts.push({
    key,
    ...extra
  });
  const award = points => {
    if (!s.tilted) s.score += points;
  };
  // -------------------------------------------------------------------------
  // Ball life
  // -------------------------------------------------------------------------
  const serve = () => {
    s.phase = "plunger";
    s.skillLane = Math.floor(random() * options.topLanes);
    s.lanes = s.lanes.map(() => false);
    machine.setTilted(false);
    machine.armKickback(s.kickbackLit);
    devices();
    machine.serve();
  };
  const endMode = completed => {
    const mode = s.mode;
    if (mode === null) return;
    s.mode = null;
    if (mode.wizard) {
      s.played.clear();
      s.rampsToMode = rules.modeLight.ramps;
      return;
    }
    if (!completed) say("modeOver", {
      name: mode.def.name
    });
    if (s.played.size >= rules.modes.length && !s.wizardLit) {
      s.wizardLit = true;
      say("wizardLit");
    }
  };
  const startEndOfBall = () => {
    endMode(false);
    s.multiball = false;
    s.superLit = false;
    const lines = [{
      label: "targets",
      count: s.tally.targets,
      value: s.tally.targets * rules.bonus.perTarget
    }, {
      label: "ramps",
      count: s.tally.ramps,
      value: s.tally.ramps * rules.bonus.perRamp
    }, {
      label: "orbits",
      count: s.tally.orbits,
      value: s.tally.orbits * rules.bonus.perOrbit
    }, {
      label: "spins",
      count: s.tally.spins,
      value: s.tally.spins * rules.bonus.perSpin
    }];
    const total = s.tilted ? 0 : lines.reduce((sum, line) => sum + line.value, 0) * s.multiplier;
    s.bonus = {
      lines,
      multiplier: s.multiplier,
      total
    };
    s.phase = "bonus";
    s.bonusTimer = rules.bonus.countdown;
  };
  const finishBall = () => {
    s.score += s.bonus?.total ?? 0;
    s.bonus = null;
    s.multiplier = 1;
    s.tally = {
      targets: 0,
      ramps: 0,
      orbits: 0,
      spins: 0
    };
    s.tilted = false;
    s.meter = 0;
    s.warnings = 0;
    if (s.extraBalls > 0) {
      s.extraBalls -= 1;
      say("shootAgain");
      serve();
      return;
    }
    if (s.ball >= options.ballsPerGame) {
      s.phase = "over";
      return;
    }
    s.ball += 1;
    serve();
  };
  const drain = event => {
    machine.removeBall(event.ball);
    const left = machine.ballsInPlay();
    if (!s.tilted && s.time < s.ballSaveUntil) {
      machine.autoLaunch();
      if (left === 0) say("ballSaved");
      return;
    }
    if (left >= 1) {
      if (s.multiball && left === 1) {
        s.multiball = false;
        s.superLit = false;
        say("multiballOver");
      }
      return;
    }
    startEndOfBall();
  };
  // -------------------------------------------------------------------------
  // Features
  // -------------------------------------------------------------------------
  const launchExtraBalls = (count, save) => {
    Array.from({
      length: count
    }).forEach(() => machine.autoLaunch());
    s.ballSaveUntil = Math.max(s.ballSaveUntil, s.time + save);
  };
  const startMultiball = () => {
    s.multiball = true;
    s.locks = 0;
    s.lockLit = false;
    s.jackpots = 0;
    s.jackpot = rules.multiball.jackpot;
    say("multiball");
    machine.pourLock();
    launchExtraBalls(rules.multiball.balls - machine.ballsInPlay(), rules.multiball.ballSave);
  };
  const startMode = (def, wizard) => {
    s.mode = {
      def,
      remaining: def.seconds,
      progress: 0,
      hits: new Set(),
      wizard
    };
    if (wizard) {
      s.wizardLit = false;
      say("wizard", {
        name: def.name
      });
      launchExtraBalls(rules.wizard.balls - machine.ballsInPlay(), rules.multiball.ballSave);
      return;
    }
    s.played.add(def.id);
    s.modeLit = false;
    s.rampsToMode = rules.modeLight.ramps;
    say("modeStart", {
      name: def.name
    });
  };
  const nextMode = () => rules.modes.find(m => !s.played.has(m.id));
  const modeShot = shot => {
    const mode = s.mode;
    if (mode === null || !mode.def.shots.includes(shot)) return;
    if (mode.def.distinct && mode.hits.has(shot)) return;
    mode.hits.add(shot);
    mode.progress += 1;
    award(mode.def.perShot);
    if (mode.progress < mode.def.goal) return;
    award(mode.def.complete);
    say("modeComplete", {
      name: mode.def.name,
      value: mode.def.complete
    });
    endMode(true);
  };
  const combo = () => {
    if (s.time - s.lastMajor <= rules.combo.window) {
      award(rules.combo.award);
      say("combo", {
        value: rules.combo.award
      });
    }
    s.lastMajor = s.time;
  };
  const lightModeAfterRamp = () => {
    if (s.mode !== null || s.modeLit || s.wizardLit || nextMode() === undefined) return;
    s.rampsToMode -= 1;
    if (s.rampsToMode > 0) return;
    s.modeLit = true;
    say("modeLit", {
      name: nextMode()?.name
    });
  };
  const bonusX = () => {
    if (s.multiplier >= rules.bonus.maxMultiplier) return;
    s.multiplier += 1;
    say("bonusX", {
      value: s.multiplier
    });
  };
  const shots = {
    ramp: () => {
      s.tally.ramps += 1;
      combo();
      if (s.multiball) {
        award(s.jackpot);
        say("jackpot", {
          value: s.jackpot
        });
        s.jackpot += rules.multiball.jackpotStep;
        s.jackpots += 1;
        if (s.jackpots % rules.multiball.superAfter === 0 && !s.superLit) {
          s.superLit = true;
          say("superLit");
        }
      }
      if (s.extraBallLit) {
        s.extraBallLit = false;
        s.extraBalls += 1;
        say("extraBall");
      }
      lightModeAfterRamp();
    },
    orbit: () => {
      s.tally.orbits += 1;
      combo();
    },
    spin: () => {
      s.tally.spins += 1;
    },
    // Hits on the closed furnace door open it and light the lock behind it.
    door: () => {
      s.tally.targets += 1;
      if (s.lockLit || s.multiball) return;
      s.doorHits += 1;
      if (s.doorHits < rules.door.hits) return;
      s.doorHits = 0;
      s.lockLit = true;
      say("doorOpen");
    },
    // The left standups as a set relight the kickback and build toward extra ball.
    standup: event => {
      s.tally.targets += 1;
      s.standups.add(event.id);
      if (!rules.standups.ids.every(id => s.standups.has(id))) return;
      s.standups.clear();
      s.sets += 1;
      award(rules.scores.standupSet);
      say("standupsComplete", {
        value: rules.scores.standupSet
      });
      if (!s.kickbackLit) {
        s.kickbackLit = true;
        machine.armKickback(true);
        say("kickbackLit");
      }
      if (s.sets % rules.extraBall.sets === 0 && !s.extraBallLit) {
        s.extraBallLit = true;
        say("extraBallLit");
      }
    },
    deadEnd: () => {
      s.tally.targets += 1;
      say("deadEnd", {
        value: rules.scores.deadEnd
      });
      combo();
      bonusX();
    },
    // The furnace scoop behind the door: locks, and super jackpots in multiball.
    scoop: () => {
      if (s.multiball && s.superLit) {
        s.superLit = false;
        award(rules.multiball.superJackpot);
        say("superJackpot", {
          value: rules.multiball.superJackpot
        });
        return;
      }
      if (!s.lockLit || s.multiball || !machine.lockBall()) return;
      s.lockLit = false;
      s.locks += 1;
      if (s.locks >= rules.locks.needed) {
        startMultiball();
        return;
      }
      say("ballLocked", {
        value: s.locks
      });
      // The locked ball stays in the crucible: a new one is fed to the plunger.
      machine.autoLaunch();
    },
    // The slag pit starts modes and the wizard mode.
    pit: () => {
      if (s.wizardLit && s.mode === null) {
        startMode(wizardMode(rules), true);
        return;
      }
      const next = nextMode();
      if (s.modeLit && s.mode === null && next !== undefined) startMode(next, false);
    },
    topLane: event => {
      const lane = Number(event.id.split("-").pop());
      if (s.time <= s.skillUntil && lane === s.skillLane) {
        s.skillUntil = -1;
        award(rules.skillShot.award);
        say("skillShot", {
          value: rules.skillShot.award
        });
      }
      s.lanes[lane] = true;
      if (!s.lanes.every(Boolean)) return;
      s.lanes = s.lanes.map(() => false);
      bonusX();
    }
  };
  const shotsOf = event => {
    switch (event.kind) {
      case "ramp":
        return ["ramp", event.id === "left-ramp" ? "leftRamp" : "rightRamp"];
      case "saucer":
        return event.id === rules.saucers.scoop ? ["scoop"] : event.id === rules.saucers.pit ? ["pit"] : [];
      case "standup":
        return event.id === rules.deadEnd ? ["deadEnd"] : ["standup"];
      case "door":
        return ["door"];
      case "bumper":
        return ["bumper"];
      case "sling":
        return ["sling"];
      case "spinner":
        {
          const orbit = event.speed >= rules.orbit.minSpeed && s.time - s.lastOrbit >= rules.orbit.cooldown;
          if (orbit) s.lastOrbit = s.time;
          return orbit ? ["spin", "orbit"] : ["spin"];
        }
      case "rollover":
        return event.group === "top-lane" ? ["topLane"] : event.group === "inlane" ? ["inlane"] : ["outlane"];
      default:
        return [];
    }
  };
  // The door, diverter and magnets follow the rules' state.
  const devices = () => {
    machine.setDoor(s.lockLit || s.multiball);
    machine.setDiverter(s.lockLit && !s.multiball && !s.tilted);
    machine.setMagnets(!s.tilted && (s.multiball || (s.mode?.wizard ?? false)));
  };
  const onEvent = event => {
    handle(event);
    devices();
  };
  const handle = event => {
    if (event.kind === "drain") {
      drain(event);
      return;
    }
    if (event.kind === "kickback") {
      s.kickbackLit = false;
      machine.armKickback(false);
      say("kickback");
    }
    // A ball still waiting in the shooter lane touches its walls and the
    // playfield as it is served; only the plunge (onPlunge) or a real shot
    // ends the wait. Rollovers keep it too: they are the skill shot.
    if (s.phase === "plunger" && event.kind !== "rollover" && event.kind !== "wall" && event.kind !== "post") s.phase = "playing";
    shotsOf(event).forEach(shot => {
      award(rules.scores[shot]);
      if (s.tilted) return;
      const running = s.mode;
      shots[shot]?.(event);
      if (running !== null && s.mode === running) modeShot(shot);
    });
  };
  // -------------------------------------------------------------------------
  // Lamps and HUD
  // -------------------------------------------------------------------------
  const modeHud = mode => ({
    name: mode.def.name,
    remaining: mode.def.kind === "timed" ? Math.max(0, mode.remaining) : null,
    progress: mode.progress,
    goal: mode.def.goal
  });
  const lamps = () => {
    const blinkIf = on => on ? "blink" : "off";
    const lit = on => on ? "on" : "off";
    const modeShots = new Set(s.mode?.def.shots ?? []);
    const skill = s.time <= s.skillUntil || s.phase === "plunger";
    // A shot's arrow blinks when the shot is called for; otherwise its
    // ladder shows progress, rungs lighting from the far end.
    const shot = (id, called, progress = 0) => called ? {
      [id]: "blink"
    } : {
      [id]: "off",
      [`${id}-ladder-2`]: lit(progress >= 1),
      [`${id}-ladder-1`]: lit(progress >= 2)
    };
    const rampsMade = s.modeLit ? 0 : rules.modeLight.ramps - s.rampsToMode;
    return {
      ...Object.fromEntries(s.lanes.map((on, i) => [`top-lane-${i}`, skill && i === s.skillLane ? "blink" : lit(on)])),
      kickback: lit(s.kickbackLit),
      // Blinks when the lock is lit; stays on for each ball already locked.
      lock: s.multiball ? "off" : s.lockLit ? "blink" : lit(s.locks > 0),
      mode: blinkIf(s.modeLit && s.mode === null),
      wizard: blinkIf(s.wizardLit),
      "super-jackpot": blinkIf(s.superLit),
      jackpot: blinkIf(s.multiball),
      "extra-ball": blinkIf(s.extraBallLit),
      "shoot-again": s.time < s.ballSaveUntil ? "blink" : lit(s.extraBalls > 0),
      ...Object.fromEntries(Array.from({
        length: rules.bonus.maxMultiplier - 1
      }, (_, i) => [`multiplier-${i + 2}`, lit(s.multiplier >= i + 2)])),
      ...shot("shot-left-ramp", s.multiball || modeShots.has("ramp") || modeShots.has("leftRamp"), rampsMade),
      ...shot("shot-right-ramp", s.multiball || modeShots.has("ramp") || modeShots.has("rightRamp"), rampsMade),
      // The door is the main target: lit while it stands closed, blinking
      // when the lock behind it is lit or a mode or super jackpot calls it.
      "shot-door": modeShots.has("door") || s.multiball && s.superLit || s.lockLit && !s.multiball ? "blink" : lit(!s.multiball),
      "shot-pit": blinkIf(modeShots.has("pit") || s.mode === null && (s.modeLit || s.wizardLit)),
      "shot-orbit": blinkIf(modeShots.has("orbit") || modeShots.has("spin")),
      "shot-lane": blinkIf(modeShots.has("deadEnd")),
      "shot-standup": modeShots.has("standup") ? "blink" : lit(s.standups.size > 0),
      // The furnace tower's windows.
      ...Object.fromEntries(rules.modes.map(m => [`mode-${m.id}`, s.mode !== null && !s.mode.wizard && s.mode.def.id === m.id ? "blink" : lit(s.played.has(m.id))])),
      "mode-wizard": s.mode?.wizard === true ? "on" : blinkIf(s.wizardLit),
      "mode-multiball": s.multiball ? "on" : blinkIf(s.lockLit)
    };
  };
  return {
    startGame: () => {
      Object.assign(s, fresh());
      machine.clearLock();
      serve();
    },
    onEvent,
    onPlunge: () => {
      if (s.phase !== "plunger") return;
      s.phase = "playing";
      s.skillUntil = s.time + rules.skillShot.window;
      s.ballSaveUntil = s.time + options.ballSave;
    },
    onFlipper: side => {
      if (s.phase === "plunger" || s.time <= s.skillUntil) {
        s.skillLane = (s.skillLane + (side === "left" ? options.topLanes - 1 : 1)) % options.topLanes;
        return;
      }
      const lanes = s.lanes;
      s.lanes = side === "left" ? [...lanes.slice(1), lanes[0]] : [lanes[lanes.length - 1], ...lanes.slice(0, -1)];
    },
    onNudge: () => {
      if (s.tilted || s.phase === "over" || s.phase === "bonus") return false;
      s.meter += rules.tilt.nudge;
      if (s.meter < rules.tilt.threshold * options.tiltScale) return true;
      s.meter = 0;
      s.warnings += 1;
      if (s.warnings <= rules.tilt.warnings) {
        say("tiltWarning", {
          value: s.warnings
        });
        return true;
      }
      s.tilted = true;
      machine.setTilted(true);
      endMode(false);
      say("tilt");
      return true;
    },
    tick: dt => {
      s.time += dt;
      s.meter = Math.max(0, s.meter - rules.tilt.decay * dt);
      devices();
      if (s.mode !== null && s.mode.def.kind === "timed") {
        s.mode.remaining -= dt;
        if (s.mode.remaining <= 0) endMode(false);
      }
      if (s.phase === "bonus") {
        s.bonusTimer -= dt;
        if (s.bonusTimer <= 0) finishBall();
      }
    },
    hud: () => ({
      phase: s.phase,
      score: s.score,
      ball: s.ball,
      multiplier: s.multiplier,
      multiball: s.multiball,
      jackpot: s.jackpot,
      mode: s.mode === null ? null : modeHud(s.mode),
      extraBalls: s.extraBalls,
      tiltWarnings: s.warnings,
      tilted: s.tilted,
      bonus: s.bonus
    }),
    lamps,
    takeCallouts: () => callouts.splice(0, callouts.length),
    cheat: kind => {
      if (s.phase === "over") return;
      if (s.phase === "plunger") s.phase = "playing";
      switch (kind) {
        case "multiball":
          if (!s.multiball) startMultiball();
          return;
        case "jackpot":
          if (!s.multiball) startMultiball();
          award(s.jackpot);
          say("jackpot", {
            value: s.jackpot
          });
          s.jackpot += rules.multiball.jackpotStep;
          return;
        case "superJackpot":
          award(rules.multiball.superJackpot);
          say("superJackpot", {
            value: rules.multiball.superJackpot
          });
          return;
        case "lock":
          if (s.multiball) return;
          s.lockLit = true;
          say("lockLit");
          return;
        case "mode":
          {
            if (s.mode !== null) return;
            const next = nextMode();
            if (next !== undefined) startMode(next, false);else startMode(wizardMode(rules), true);
            return;
          }
        case "modeComplete":
          {
            const mode = s.mode;
            if (mode === null) return;
            award(mode.def.complete);
            say("modeComplete", {
              name: mode.def.name,
              value: mode.def.complete
            });
            endMode(true);
            return;
          }
        case "wizard":
          if (s.mode === null) startMode(wizardMode(rules), true);
          return;
        case "extraBall":
          s.extraBalls += 1;
          say("extraBall");
          return;
        case "bonusX":
          bonusX();
          return;
        case "skillShot":
          award(rules.skillShot.award);
          say("skillShot", {
            value: rules.skillShot.award
          });
          return;
        case "points":
          award(1_000_000);
          return;
        case "ballSave":
          s.ballSaveUntil = s.ballSaveUntil > s.time + 3600 ? -1 : Infinity;
          say("ballSaved");
          return;
        default:
      }
    }
  };
};