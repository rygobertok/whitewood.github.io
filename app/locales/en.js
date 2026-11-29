/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
export const en = {
  pageTitle: "Whitewood · Pinball",
  startup: {
    loading: "Warming up the table",
    failed: "The table failed to power on"
  },
  title: {
    name: "Whitewood",
    kicker: "A pinball machine",
    play: "Start game",
    best: "High score",
    scores: "High scores",
    settings: "Settings"
  },
  scores: {
    heading: "High scores",
    rank: "Rank",
    initials: "Player",
    score: "Score",
    date: "Date",
    empty: "No scores on this machine yet. Finish a game to put the first one on the board.",
    back: "Back"
  },
  entry: {
    heading: "New high score",
    rank: n => `Rank ${n} on this machine`,
    label: "Your initials",
    hint: "Up to three letters or numbers",
    save: "Enter"
  },
  settings: {
    heading: "Settings",
    back: "Done",
    play: "Play",
    advanced: "More settings",
    controls: "Controls",
    graphics: "Graphics and hardware",
    data: "Saved data",
    options: {
      ballsPerGame: {
        label: "Balls per game",
        choices: {
          "3": "3",
          "5": "5"
        }
      },
      ballSave: {
        label: "Ball save",
        hint: "How long after the plunge a drained ball comes back",
        choices: {
          off: "Off",
          short: "6 s",
          normal: "12 s",
          long: "20 s"
        }
      },
      soundStage: {
        label: "Sound output",
        hint: "Sounds come from where they happen on the table. Surround needs a 5.1 output and plays the room through the rear speakers; without one it plays as stereo",
        choices: {
          speakers: "Speakers",
          headphones: "Headphones (3D)",
          surround: "Surround 5.1"
        }
      },
      camera: {
        label: "View",
        choices: {
          player: "Player",
          overhead: "Overhead",
          low: "Low"
        }
      },
      quality: {
        label: "Quality",
        hint: "Auto starts at the best this device can hold and steps down only when frames run slow",
        choices: {
          auto: "Auto",
          low: "Low",
          medium: "Medium",
          high: "High",
          ultra: "Ultra"
        }
      },
      tilt: {
        label: "Tilt sensitivity",
        hint: "How hard you can nudge before a warning",
        choices: {
          forgiving: "Forgiving",
          standard: "Standard",
          strict: "Strict"
        }
      },
      touchLayout: {
        label: "Touch plunger",
        hint: "Which half of the screen also pulls the plunger",
        choices: {
          standard: "Right half",
          "left-handed": "Left half"
        }
      },
      reducedMotion: {
        label: "Reduce motion",
        choices: {
          system: "Device setting",
          on: "On",
          off: "Off"
        }
      },
      resolution: {
        label: "Render resolution",
        choices: {
          tier: "From quality",
          "50": "50%",
          "75": "75%",
          "100": "100%"
        }
      },
      frameRate: {
        label: "Frame rate limit",
        choices: {
          display: "Display",
          "30": "30",
          "60": "60",
          "120": "120"
        }
      },
      antialias: {
        label: "Edge smoothing",
        choices: {
          tier: "From quality",
          on: "On",
          off: "Off"
        }
      },
      shadows: {
        label: "Shadows",
        choices: {
          tier: "From quality",
          off: "Off",
          low: "Soft",
          high: "Sharp"
        }
      },
      gpu: {
        label: "Graphics processor",
        hint: "Some browsers ignore this. Takes effect on the next game.",
        choices: {
          "high-performance": "Fastest",
          "low-power": "Battery saver",
          default: "Browser default"
        }
      }
    },
    toggles: {
      haptics: {
        label: "Vibration",
        hint: "A short buzz on flips and hits, on phones that support it"
      },
      screenShake: {
        label: "Screen shake",
        hint: "The table jolts on nudges, tilts and big hits; off whenever Reduce motion is on"
      },
      frameReadout: {
        label: "Frame time readout",
        hint: "Shows frames per second and the current quality level"
      }
    },
    keys: {
      heading: "Keyboard",
      change: "Change",
      press: "Press a key",
      none: "Not set",
      reset: "Restore default keys"
    },
    actions: {
      leftFlipper: "Left flipper",
      rightFlipper: "Right flipper",
      plunger: "Plunger",
      nudgeLeft: "Nudge left",
      nudgeRight: "Nudge right",
      nudgeUp: "Nudge forward",
      pause: "Pause"
    },
    reset: {
      label: "Clear high scores",
      hint: "Removes every score saved on this device",
      confirm: "Clear all scores",
      cancel: "Keep them",
      done: "High scores cleared"
    },
    nextGame: "Balls per game and ball save apply from the next game",
    sound: "Sound",
    volumes: {
      effects: "Volume",
      off: "Off",
      percent: n => `${n}%`
    }
  },
  hints: {
    flip: "Hold to flip",
    launch: "Drag down to launch",
    nudge: "Swipe here to nudge",
    keys: {
      heading: "Controls",
      leftFlipper: "Left flipper",
      rightFlipper: "Right flipper",
      plunger: "Plunger: hold to pull, let go to fire",
      nudge: "Nudge left, right, forward",
      pause: "Pause"
    }
  },
  backdrop: {
    mode: "Mode"
  },
  play: {
    score: "Score",
    ball: "Ball",
    pause: "Pause",
    multiplier: n => `Bonus ${n}×`,
    multiball: "Multiball",
    jackpot: "Jackpot",
    seconds: n => `${n}s`,
    progress: (done, goal) => `${done} of ${goal}`,
    warnings: n => n === 1 ? "Warning" : `Warning ${n}`,
    tilted: "Tilt",
    readout: (fps, ms, tier, auto) => `${fps} fps · ${ms} ms · ${tier}${auto ? " (auto)" : ""}`
  },
  bonus: {
    heading: "Bonus",
    targets: "Targets",
    ramps: "Ramps",
    orbits: "Orbits",
    spins: "Spins",
    multiplier: n => `× ${n}`,
    total: "Total bonus",
    tilted: "No bonus after a tilt"
  },
  callouts: {
    skillShot: v => `Skill shot · ${v}`,
    ballSaved: () => "Ball saved",
    combo: v => `Combo · ${v}`,
    doorOpen: () => "Door open · lock is lit",
    standupsComplete: v => `Targets complete · ${v}`,
    lockLit: () => "Launcher ready · lock is lit",
    ballLocked: v => `Ball ${v} loaded`,
    multiball: () => "They're here · multiball",
    multiballOver: () => "Multiball over",
    jackpot: v => `Jackpot · ${v}`,
    superLit: () => "Super jackpot lit at the door",
    superJackpot: v => `Super jackpot · ${v}`,
    modeLit: (_, name) => `${name} ready at the silo`,
    modeStart: (_, name) => name,
    modeComplete: (v, name) => `${name} complete · ${v}`,
    modeOver: (_, name) => `${name} over`,
    wizardLit: () => "Invasion lit at the silo",
    wizard: (_, name) => name,
    extraBallLit: () => "Extra ball lit on the ramps",
    extraBall: () => "Extra ball",
    shootAgain: () => "Shoot again",
    kickbackLit: () => "Kickback lit",
    kickback: () => "Kickback",
    deadEnd: v => `Dead end · ${v}`,
    bonusX: v => `Bonus ${v}×`,
    tiltWarning: v => v === "1" ? "Warning" : `Warning ${v}`,
    tilt: () => "Tilt"
  },
  cheat: {
    heading: "Cheats",
    labels: {
      multiball: "Multiball",
      jackpot: "Jackpot",
      superJackpot: "Super jackpot",
      lock: "Light lock",
      mode: "Start mode",
      modeComplete: "Complete mode",
      wizard: "Invasion",
      extraBall: "Extra ball",
      bonusX: "Bonus ×",
      skillShot: "Skill shot",
      points: "+1,000,000",
      ballSave: "Endless ball save"
    }
  },
  pause: {
    heading: "Paused",
    resume: "Resume",
    restart: "Restart game",
    settings: "Settings",
    quit: "Leave table"
  },
  results: {
    heading: "Game over",
    finalScore: "Final score",
    best: "High score",
    again: "Play again",
    title: "Title"
  },
  errors: {
    heading: "The table jammed",
    retry: "Try again"
  }
};