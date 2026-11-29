/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: every tunable gameplay number: physics rate and solver,
// ball, flipper and material properties, rules, and input bindings.
// Units are SI: meters, seconds, kilograms, radians unless named in degrees.
export const config = {
  physics: {
    step: 1 / 480,
    maxFrameTime: 0.25,
    gravity: 9.81,
    // Rubber and flippers strike level: for a moment after a ball touches
    // one, its upward speed near the playfield is held to this (m/s). The
    // solver's friction otherwise turns a rolling ball's topspin into a
    // climb up the rubber face, and balls left flippers and slings up to
    // 100 mm high, over the inlane guides and into the glass.
    rubberLift: {
      cap: 0.25,
      window: 0.06,
      near: 0.012
    },
    lengthUnit: 0.1,
    solverIterations: 4,
    contactFrequency: 30,
    predictionDistance: 0.02,
    ccdSubsteps: 1,
    flipperSubsteps: 4
  },
  ball: {
    radius: 0.013494,
    mass: 0.0806,
    linearDamping: 0.02,
    angularDamping: 0.05
  },
  flipper: {
    length: 0.0582,
    baseRadius: 0.0115,
    tipRadius: 0.0065,
    height: 0.022,
    restDegrees: 30,
    upDegrees: -25,
    strokeTime: 0.025,
    returnTime: 0.06
  },
  devices: {
    post: {
      radius: 0.0055,
      height: 0.032
    },
    bumper: {
      radius: 0.0335,
      height: 0.044,
      kick: 1.9
    },
    sling: {
      height: 0.03,
      kick: 1.7,
      threshold: 0.25
    },
    rollover: {
      radius: 0.011
    },
    drop: {
      width: 0.024,
      thickness: 0.006,
      height: 0.032
    },
    standup: {
      width: 0.022,
      thickness: 0.006,
      height: 0.03
    },
    spinner: {
      height: 0.03,
      spinsPerSpeed: 9,
      decay: 1.6
    },
    gate: {
      thickness: 0.003,
      height: 0.03
    },
    saucer: {
      radius: 0.012,
      captureSpeed: 1.6,
      hold: 1.1,
      eject: 1.3,
      sink: 0.004
    },
    kickback: {
      radius: 0.011,
      speed: 2.8
    },
    ramp: {
      floor: 0.003,
      wall: 0.003,
      switchRadius: 0.014,
      skirtBelow: 0.04,
      capSlant: 0.7,
      capOverhang: 0.012
    },
    wire: {
      radius: 0.0016,
      funnel: 6,
      mouth: 0.03,
      cage: 0.032,
      // Bend radius (m) under which a side wire is added outside the turn, and
      // under which the outside gets a top wire and the inside a side wire too.
      bends: {
        gentle: 0.8,
        tight: 0.12,
        reach: 6,
        span: 4
      },
      // Path points at the end of a wire return that keep side wires both
      // sides: the run-out down to the inlane.
      runout: 20,
      // Physics wall height for 0, 1 or 2 extra wires on a side: the lip
      // stands in for the groove the two bottom wires make.
      wallFor: [0.008, 0.024, 0.036],
      // Hoops welded across the wires, every so many path points.
      hoops: {
        straightEvery: 36,
        bendEvery: 8,
        drop: 0.0025,
        radius: 0.0011
      },
      rails: [[0.0075, 0.0004], [0.0165, 0.011], [0.0165, 0.028]]
    },
    door: {
      height: 0.03,
      thickness: 0.006,
      swingSeconds: 0.18,
      openDegrees: 80,
      // How deep behind the door a ball keeps it from closing: the pocket's depth.
      guard: 0.085
    },
    crucible: {
      liftSpeed: 0.13,
      pourSpeed: 0.35,
      pourGap: 0.45,
      tipSeconds: 0.35,
      releaseSpeed: 0.7
    },
    diverter: {
      sensorRadius: 0.012,
      chuteSpeed: 0.6,
      swingSeconds: 0.12
    },
    magnet: {
      pulseOn: 0.16,
      pulseEvery: 1.2
    }
  },
  // Glow around lit inserts, flashers and bumpers (high and ultra tiers).
  // Only the lamps bloom: the threshold sits above lit metal's highlights.
  bloom: {
    threshold: 2.2,
    intensity: 0.6,
    radius: 0.45
  },
  // The machine's own light (meters; intensities in the renderer's units).
  lighting: {
    // Small warm lamps low on the playfield, as real GI sits: under the
    // sling plastics, along the inlanes, under the ramp entrances, around the
    // bumpers and top lanes, all well clear of the cabinet walls so the light
    // pools on the art instead of flaring on the walls.
    gi: {
      positions: [[-0.165, 0.27], [-0.145, 0.318], [0.131, 0.27], [0.111, 0.318], [-0.115, 0.1], [0.095, 0.1], [-0.12, -0.25], [0.06, -0.25], [-0.045, -0.37], [-0.165, -0.1], [0.15, -0.1], [0, 0.17]],
      // Each lamp lays a soft warm pool on the art (a glow decal, so it
      // costs no per-pixel light and leaves no glint in the clear coat).
      pool: 0.24,
      strength: 0.013,
      height: 0.0016
    },
    // The bulb under each cap: low, inside the body, so it lights the
    // playfield around the bumper; the cap's own glow shows the bulb.
    bumper: {
      height: 0.018,
      intensity: 0.16,
      idle: 0.025,
      range: 0.16,
      fade: 0.2
    },
    // Colored washes from LED strips under the plastics.
    accents: {
      positions: [[-0.17, -0.22], [0.15, 0.07], [-0.17, 0.15], [0.02, -0.42]],
      height: 0.03,
      intensity: 0.008,
      range: 0.2
    },
    flasherDome: 0.011,
    flasher: {
      intensity: 0.2,
      range: 0.36,
      pulse: 0.09,
      dome: 9
    },
    flashers: {
      furnace: {
        at: [0.021, -0.142],
        height: 0.07,
        inside: true
      },
      arch: {
        at: [-0.01, -0.465],
        height: 0.05
      },
      left: {
        at: [-0.222, 0.2],
        height: 0.058
      },
      right: {
        at: [0.188, 0.2],
        height: 0.058
      }
    },
    // Hit pulses: how many can show at once, and their colors.
    pulse: {
      pool: 24,
      colors: {
        warm: 0xffa040,
        red: 0xff3020,
        white: 0xfff0d0
      }
    },
    glow: {
      spread: 5.5,
      height: 0.0002,
      strength: 0.55
    }
  },
  // Inserts are drawn this much larger than their data size, closer to real
  // playfield inserts; the printed surrounds follow.
  inserts: {
    scale: 1.45
  },
  // Hit pause, in seconds, for the moments that deserve one.
  hitPause: {
    jackpot: 0.06,
    superJackpot: 0.14,
    multiball: 0.1,
    wizard: 0.14,
    modeComplete: 0.08,
    extraBall: 0.08,
    skillShot: 0.06
  },
  // Ball search: a ball still for `after` seconds anywhere it should not rest
  // gets the kick a real machine's coil pulses would give it.
  search: {
    after: 4,
    still: 0.02,
    kick: 0.7,
    hop: 0.5
  },
  // How the mechanisms are drawn (meters); their behavior is in `devices`.
  mechanismLook: {
    supports: {
      standoff: 0.004
    }
  },
  materials: {
    wood: {
      restitution: 0.55,
      friction: 0.25
    },
    steel: {
      restitution: 0.45,
      friction: 0.15
    },
    wire: {
      restitution: 0.12,
      friction: 0.08
    },
    rubber: {
      restitution: 0.8,
      friction: 0.6
    },
    plastic: {
      restitution: 0.5,
      friction: 0.2
    },
    ball: {
      restitution: 0.5,
      friction: 0.15
    },
    playfield: {
      restitution: 0.2,
      friction: 0.12
    },
    flipper: {
      restitution: 0.55,
      friction: 0.6
    }
  },
  cameras: {
    player: {
      fov: 36,
      elevationDegrees: 42,
      aim: 0.04,
      margin: 0.02
    },
    overhead: {
      fov: 34,
      elevationDegrees: 76,
      aim: 0.02,
      margin: 0.03
    },
    low: {
      fov: 44,
      elevationDegrees: 34,
      aim: 0.22,
      margin: 0.02
    }
  },
  cameraReach: {
    back: 0.025,
    front: 0.075
  },
  // On wide screens the frame is the playfield's: it ends at the lockdown
  // bar and lets the cabinet front and coin door run off the bottom.
  cameraReachWide: {
    back: 0.025,
    front: 0.012
  },
  // How far below the playfield the showcase frames the cabinet front.
  cameraShowcaseDrop: 0.32,
  // How high above the playfield the front of the frame must reach (the
  // lockdown bar's top).
  cameraFrontHeight: 0.035,
  // Aspects (width over height) from which the wide framing applies.
  wideAspect: 1.2,
  // The apron (meters): its left edge, front edge (clear of the flippers'
  // sweep), the drain notch between the flippers and how deep it runs, the
  // shell's height (its front lip leaves room for a ball under it) and the
  // lip's depth.
  apron: {
    left: -0.2672,
    front: 0.452,
    notch: [-0.043, 0.009],
    notchDepth: 0.505,
    height: 0.04,
    lip: 0.009
  },
  // The flying saucers in the corners behind the arch (meters): where they
  // stand, hull radius, hover height, how far they bob and rise in fever,
  // running-light count and colors (off, on), the lit cabin (calm, hot), the
  // tractor beam's color, strength and how long it shines (seconds), and the
  // wizard mode's name.
  // The flying saucers in the upper corners: chrome lenses with green glass
  // domes on clear stands.
  saucer: {
    // One in each upper corner.
    at: [[-0.212, -0.49], [0.206, -0.494]],
    radius: 0.044,
    // Low enough that the dome stays under the glass at full lift.
    height: 0.066,
    lift: 0.018,
    bob: 0.004,
    bank: -0.3,
    lights: 12,
    lightOff: 0x6a3a10,
    lightOn: 0xffe0a0,
    cabin: 0x1f6a54,
    cabinHot: 0x8affd2,
    beam: 0x7affc8,
    beamAlpha: 0.22,
    beamTime: 2.2,
    wizardName: "Invasion"
  },
  // The army's missile launcher behind the center scoop, which is the ball
  // lock: balls are loaded into the ammo tray at its front (`crucible` in the
  // table data) and fired back into play at multiball. On a jackpot it
  // swings round and fires a missile at the saucer.
  launcher: {
    center: [0, -0.122],
    deck: 0.054,
    paint: 0x434a2e,
    missile: 0xc9c2ab,
    fin: 0x7e2a1e,
    stripe: 0xb8952a,
    lampOff: 0x3a2508,
    lampOn: 0xffc04a,
    // Cradle elevation at rest and when firing (radians), and the slow
    // scan to either side.
    rest: 0.2,
    raised: 0.7,
    scan: 0.45,
    flight: 0.8,
    peak: 0.112,
    reload: 1.6,
    scale: 1.3
  },
  toys: {
    // Bulbs down each inner side wall: how many, from and to (z), their
    // height, color, brightness and how long a chase runs (seconds).
    wallLamps: {
      count: 12,
      from: -0.25,
      to: 0.3,
      height: 0.042,
      // Socket and bulb radii (m); glow and spill sizes (m).
      socket: 0.007,
      bulb: 0.0046,
      halo: 0.03,
      spill: [0.05, 0.05],
      haloAlpha: 0.55,
      spillAlpha: 0.32,
      dark: 0x2a1c10,
      color: 0xffa83a,
      invasion: 0x7affc8,
      hot: 0xfff4dc,
      // Filament response per second: heating, cooling.
      heat: 30,
      cool: 9,
      chase: 1.8
    }
  },
  // The canvas is this much wider than the cabinet needs, room for glow.
  stageSpread: 1.12,
  plungerLook: {
    // At rest the knob's ferrule sits against the end of the plate's bushing
    // (12 mm long); the pull draws it out from there by the travel.
    exposed: 0.013,
    shaft: 0.0032,
    tip: [[0, 0], [0.007, 0.0008], [0.0085, 0.004], [0.0085, 0.012], [0.004, 0.012]],
    ferrule: [[0.0032, 0], [0.008, 0.001], [0.0095, 0.004], [0.0095, 0.008], [0.0105, 0.009]],
    ferruleLength: 0.009,
    knob: [[0.0105, 0], [0.013, 0.004], [0.0148, 0.012], [0.0148, 0.036], [0.0132, 0.045], [0.009, 0.0505], [0, 0.0515]],
    plate: [[0.004, -0.001], [0.022, -0.001], [0.024, 0.001], [0.023, 0.003], [0.008, 0.004], [0.006, 0.012], [0.004, 0.012]],
    turns: 16,
    springRadius: 0.0072,
    wire: 0.00115
  },
  // The cabinet body under the playfield (meters) and the front legs.
  cabinet: {
    depth: 0.32,
    wall: 0,
    barRadius: 0.012,
    headBase: 0.13,
    frontLeg: 0.72
  },
  // The backbox on the cabinet's back end (meters): its height, depth, how
  // far it overhangs the cabinet each side, the speaker panel's height, the
  // display's size (128x32 dots), the speaker grilles' radius, the display's
  // glow, how long a callout holds and how often the display may redraw.
  backbox: {
    height: 0.5,
    depth: 0.2,
    overhang: 0.02,
    panel: 0.15,
    display: [0.33, 0.0825],
    speaker: 0.045,
    glow: 3.2,
    calloutMs: 2200,
    // Each line of the bonus count on the display (milliseconds).
    bonusStepMs: 420,
    frameMs: 50,
    lean: 44
  },
  ballSaveSeconds: {
    off: 0,
    short: 6,
    normal: 12,
    long: 20
  },
  quality: {
    // Every tier renders at full sharpness (up to this many pixels per CSS
    // pixel); tiers save frame time with effects, never resolution.
    maxDpr: 2,
    order: ["low", "medium", "high", "ultra"],
    tiers: {
      ultra: {
        antialias: true,
        shadows: "high",
        bloom: true,
        reflections: true
      },
      high: {
        antialias: true,
        shadows: "low",
        bloom: true,
        reflections: true
      },
      medium: {
        antialias: true,
        shadows: "low",
        bloom: false,
        reflections: true
      },
      low: {
        antialias: false,
        shadows: "off",
        bloom: false,
        reflections: false
      }
    },
    touchStart: "high",
    desktopStart: "ultra",
    slowRatio: 1.3,
    slowSeconds: 2,
    smoothRatio: 1.08,
    smoothSeconds: 20,
    retryAfter: 60,
    window: 240
  },
  tiltScale: {
    forgiving: 1.5,
    standard: 1,
    strict: 0.7
  },
  haptics: {
    flip: 8,
    kick: 5,
    tilt: 60,
    gap: 0.06
  },
  audio: {
    // Where sounds sit for the player at the front of the cabinet (meters).
    space: {
      spread: 0.85,
      farGain: 0.7,
      roomNear: 0.12,
      roomFar: 0.4,
      listener: {
        height: 0.45,
        back: 0.35
      },
      scale: 2
    },
    // The cabinet and room: a short, dense reverb; in surround it feeds the rear speakers.
    room: {
      seconds: 0.55,
      decay: 3.2,
      rearShare: 0.75,
      lfe: 0.25
    },
    files: ["flipper-1", "flipper-2", "flipper-3", "flipper-4", "bumper-1", "bumper-2", "plunger", "drain"],
    // Synthesized reward cues: the key they are written in (Hz, E5), their
    // loudness, and how close hits must come to build a streak (ms).
    cues: {
      key: 659.25,
      gain: 0.34,
      streakMs: 900
    },
    clips: {
      flipperUp: {
        samples: ["flipper-1", "flipper-2", "flipper-3", "flipper-4"],
        gain: 0.8,
        rate: 1,
        jitter: 0.03
      },
      flipperDown: {
        samples: ["flipper-1", "flipper-2", "flipper-3", "flipper-4"],
        gain: 0.22,
        rate: 0.8,
        jitter: 0.03
      },
      bumper: {
        samples: ["bumper-1", "bumper-2"],
        gain: 0.9,
        rate: 1,
        jitter: 0.04
      },
      sling: {
        samples: ["bumper-1", "bumper-2"],
        gain: 0.7,
        rate: 1.18,
        jitter: 0.04
      },
      kickback: {
        samples: ["bumper-2"],
        gain: 1,
        rate: 0.85,
        jitter: 0.02
      },
      drop: {
        samples: ["bumper-1"],
        gain: 0.5,
        rate: 0.62,
        jitter: 0.03
      },
      saucer: {
        samples: ["bumper-2"],
        gain: 0.55,
        rate: 0.72,
        jitter: 0.03
      },
      drain: {
        samples: ["drain"],
        gain: 0.9,
        rate: 1,
        jitter: 0
      },
      plunger: {
        samples: ["plunger"],
        gain: 1,
        rate: 1,
        jitter: 0.02
      },
      knocker: {
        samples: ["bumper-1"],
        gain: 1,
        rate: 0.5,
        jitter: 0
      },
      // Mechanisms: the same solenoid recordings at the pitch of each coil.
      diverter: {
        samples: ["bumper-2"],
        gain: 0.55,
        rate: 0.92,
        jitter: 0.03
      },
      lift: {
        samples: ["bumper-1"],
        gain: 0.95,
        rate: 0.66,
        jitter: 0.03
      },
      tip: {
        samples: ["bumper-2"],
        gain: 0.7,
        rate: 0.52,
        jitter: 0.02
      },
      door: {
        samples: ["bumper-2"],
        gain: 0.5,
        rate: 0.8,
        jitter: 0.03
      },
      search: {
        samples: ["bumper-1"],
        gain: 0.6,
        rate: 1.1,
        jitter: 0.05
      }
    },
    // The launcher's synthesized sounds.
    effects: {
      gain: 0.5
    },
    impacts: {
      steel: {
        minSpeed: 0.3,
        fullSpeed: 3,
        gain: 0.3,
        frequency: 2600,
        q: 5,
        decay: 0.04
      },
      wood: {
        minSpeed: 0.3,
        fullSpeed: 3,
        gain: 0.35,
        frequency: 320,
        q: 2,
        decay: 0.08
      },
      rubber: {
        minSpeed: 0.4,
        fullSpeed: 3,
        gain: 0.3,
        frequency: 420,
        q: 1.5,
        decay: 0.05
      },
      plastic: {
        minSpeed: 0.3,
        fullSpeed: 3,
        gain: 0.4,
        frequency: 900,
        q: 2.5,
        decay: 0.05
      },
      playfield: {
        minSpeed: 0.6,
        fullSpeed: 2,
        gain: 0.45,
        frequency: 140,
        q: 1.2,
        decay: 0.1
      }
    },
    roll: {
      cutoff: 180,
      rampCutoff: 700,
      perSpeed: 70,
      gain: 0.35,
      maxSpeed: 4,
      smoothing: 0.03,
      body: {
        frequency: 110,
        q: 1.8,
        gain: 9
      }
    }
  },
  rules: {
    ballsPerGame: 3
  },
  plunger: {
    minSpeed: 1.3,
    maxSpeed: 3.2,
    pullTime: 0.7,
    laneReach: 0.06,
    autoSpeed: 3.9,
    travel: 0.028,
    width: 0.026,
    depth: 0.012,
    height: 0.022,
    drawSpeed: 0.06,
    dragFraction: 0.22
  },
  nudge: {
    speed: 0.14,
    upward: 0.1
  },
  touch: {
    swipeZone: 0.4,
    swipeDistance: 0.06,
    swipeTime: 220
  },
  hudInterval: 0.1,
  seed: 1,
  bindings: {
    leftFlipper: ["ShiftLeft", "KeyZ", "ArrowLeft"],
    rightFlipper: ["ShiftRight", "Slash", "ArrowRight"],
    plunger: ["Space", "ArrowDown", "Enter"],
    nudgeLeft: ["KeyA"],
    nudgeRight: ["KeyD"],
    nudgeUp: ["KeyW"],
    pause: ["Escape", "KeyP"]
  }
};