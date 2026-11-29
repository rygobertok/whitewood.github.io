/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: design-system values CSS cannot express, read by the 3D
// table: material colors and finishes, light colors and strengths, flash curves.
export const tokens = {
  materials: {
    playfield: {
      baseColor: 0x1d3557,
      roughness: 0.55,
      metallic: 0,
      clearcoat: {
        factor: 1,
        roughness: 0.06
      }
    },
    // The cabinet body: satin black paint under a soft clear coat.
    wood: {
      baseColor: 0x111113,
      roughness: 0.45,
      metallic: 0,
      clearcoat: {
        factor: 0.45,
        roughness: 0.22
      }
    },
    steel: {
      baseColor: 0xdde1e6,
      roughness: 0.12,
      metallic: 1
    },
    ball: {
      baseColor: 0xdfe3e8,
      roughness: 0.025,
      metallic: 1
    },
    flipperBody: {
      baseColor: 0xf6f3ec,
      roughness: 0.22,
      metallic: 0,
      clearcoat: {
        factor: 0.6,
        roughness: 0.08
      }
    },
    flipperRubber: {
      baseColor: 0xc4141f,
      roughness: 0.55,
      metallic: 0
    },
    rubber: {
      baseColor: 0xebe7de,
      roughness: 0.88,
      metallic: 0
    },
    bumperBase: {
      baseColor: 0x1b1b1f,
      roughness: 0.5,
      metallic: 0
    },
    bumperSkirt: {
      baseColor: 0xf4f1ea,
      roughness: 0.4,
      metallic: 0
    },
    dropTarget: {
      baseColor: 0xf2c14e,
      roughness: 0.45,
      metallic: 0
    },
    standup: {
      baseColor: 0xf2f0ea,
      roughness: 0.25,
      metallic: 0,
      clearcoat: {
        factor: 0.5,
        roughness: 0.1
      }
    },
    spinnerFlap: {
      baseColor: 0xd8dde3,
      roughness: 0.22,
      metallic: 1
    },
    saucer: {
      baseColor: 0x0b0c10,
      roughness: 0.6,
      metallic: 0
    }
  },
  // The room behind the machine: one palette per mood. The wall (top,
  // bottom); glow and accent color the backdrop's type; warm tints the
  // machine's light on the wall and floor, hot is the color of a flash, and
  // pulse the light's breathing period in seconds.
  backdrop: {
    heat: {
      stoke: 0.06,
      cool: 0.12
    },
    moods: {
      rest: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#ffb15a",
        hot: "#ffd9a0",
        warm: "#ff6a1a",
        pulse: 4
      },
      smelt: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#ffd166",
        hot: "#fff0b0",
        warm: "#ff8c1a",
        pulse: 2.4
      },
      temper: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#a8ecff",
        hot: "#e6fbff",
        warm: "#2ec4ff",
        pulse: 3
      },
      anneal: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#ffb3cf",
        hot: "#ffe0ec",
        warm: "#ff4f8f",
        pulse: 3.6
      },
      cast: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#c6ffe6",
        hot: "#eafff5",
        warm: "#39f0a8",
        pulse: 3
      },
      multiball: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#fff1d6",
        hot: "#ffffff",
        warm: "#ffc060",
        pulse: 1.2
      },
      wizard: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#ffd34d",
        hot: "#fff3c4",
        warm: "#ff4a1a",
        pulse: 0.8
      },
      tilt: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#8a8a8a",
        hot: "#777777",
        warm: "#444444",
        pulse: 6
      },
      bonus: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#b8cdff",
        hot: "#e0e9ff",
        warm: "#5a86ff",
        pulse: 5
      },
      over: {
        top: "#090a0d",
        bottom: "#15171c",
        glow: "#22252d",
        accent: "#9aa0b8",
        hot: "#c0c4d8",
        warm: "#5a5f78",
        pulse: 6
      }
    }
  },
  // The printed playfield.
  // The printed art's tint: a little under white so the lit 3D parts stand in
  // front of it, as on a real machine where the art is under the clear coat.
  artTint: 0xffffff,
  art: {
    font: '"Big Shoulders Display", "Arial Narrow", sans-serif',
    fieldHot: 0x3f86ff,
    fieldMid: 0x1a3f9e,
    fieldEdge: 0x0a1748,
    stripeLight: 0xd8202c,
    stripeDark: 0x5a0610,
    gold: 0xffc93a,
    lowerHot: 0xe8331c,
    lowerMid: 0x6a0c20,
    lowerEdge: 0x1a0418,
    burst: [0xd8141c, 0xff6a10, 0xffc21a, 0xfff07a],
    burstWidth: 0.4,
    // The border art: the share of its width the steel strip takes, the
    // rest being gears either side.
    border: {
      strip: 0.65
    },
    // The painted tower: its center x, top z and width (meters). The mode
    // inserts sit in its windows; designs/table.py uses the same numbers.
    tower: {
      x: 0,
      top: -0.002,
      width: 0.14
    },
    // The lower field: where its logo oval's center goes, its width, how far
    // down the image the oval's center is, the z span drawn and its fades.
    lowerField: {
      at: [-0.017, 0.316],
      width: 0.4,
      oval: 0.411,
      span: [0.13, 0.5],
      fade: 0.06
    },
    // The apron art: its center (x, z) and width, meters.
    apron: {
      at: [-0.017, 0.4735],
      width: 0.3
    },
    steelLight: 0x7d8aa6,
    steelDark: 0x2c3448,
    rivet: 0xd9dee8,
    hazard: 0xffd21a,
    plateTop: 0x5a0a14,
    plateBottom: 0x22040a,
    ember: 0xff6a1a,
    ray: 0xffe08a,
    surround: 0x05070d,
    logoHot: 0xffc46a,
    pinstripeInset: 0.012,
    keyline: 0.0011,
    insertInk: 0x1a0c04,
    logo: {
      at: [-0.017, 0.316],
      size: 0.025,
      width: 0.165
    }
  },
  // Shadows baked under the parts that never move (playfieldArt.ts): their
  // strength, blur (meters), the spread around walls, and the offset away
  // from the key light.
  contactShadow: {
    offset: [-0.0015, -0.002],
    wall: 0.7,
    wallBlur: 0.004,
    wallSpread: 0.003,
    post: 0.75,
    postBlur: 0.004,
    bumper: 0.8,
    bumperBlur: 0.008,
    sling: 0.65
  },
  // The bare birch playfield (playfieldArt.ts): its pale and dark tones as
  // RGB, and how much each scale of grain darkens it.
  wood: {
    light: [214, 176, 124],
    dark: [138, 92, 52],
    fiber: 0.3,
    band: 0.36,
    figure: 0.3,
    // Wear where the ball runs most: how dark, and how wide (meters).
    wear: {
      alpha: 0.09,
      width: 0.035
    },
    // The darkening toward the corners and along the side walls.
    edge: "#8a7a6a",
    side: "#9a8878"
  },
  // The arcade the machine reflects (environment.ts).
  room: {
    ceiling: "#22242b",
    wall: "#15171d",
    spill: "#4a3020",
    floor: "#121014",
    tube: "#fff6ea",
    screens: ["#ff8a3a", "#5aa8ff", "#ffd24a", "#e8eef8", "#4a90e0"],
    neonWarm: "#ff7a2a",
    neonCool: "#3a8aff",
    backbox: "#ff8a3a",
    wash: "#3a3632",
    // How far past white the lights shine, in linear light.
    emission: 5
  },
  lighting: {
    gi: 0xffe4c4,
    giFever: 0xffb878,
    accents: [0xfff0dc, 0xfff0dc, 0xfff0dc, 0xfff0dc],
    flashers: {
      furnace: 0xff8a20,
      arch: 0xffa030,
      left: 0xff3020,
      right: 0xff3020
    }
  },
  // The crucible's rim: glows brighter with every ball it holds.
  // The ball lock tray: satin brushed stainless, so its form reads under
  // any light.
  // Cast iron for the crucible and the furnace door: dark, with a dull sheen.
  castIron: {
    baseColor: 0x3d4045,
    roughness: 0.62,
    metallic: 0.85
  },
  molten: {
    baseColor: 0x2a2d32,
    roughness: 0.3,
    glow: 0xffffff,
    idle: 0,
    perBall: 0
  },
  magnet: {
    glow: 0x7fd3ff,
    on: 0.8
  },
  // Candy caps: translucent, lit from inside all the time, blazing when hit.
  // Atomic-age pop bumpers: translucent amber caps with a small radiation
  // symbol printed on them, worn where the ball strikes, over bodies of
  // uranium glass: pale, milky yellow-green that shows its green glow only
  // when the bulb under it flares.
  bumperCap: {
    colors: [0xc98a1c, 0xc98a1c, 0xc98a1c],
    // The uranium glass; the warm bulb under each cap; the glass's glow.
    glass: 0xdfe6b4,
    bulb: 0xffc274,
    light: 0xa8ff6a,
    // Molded plastic, satin rather than glass-smooth, so the room's tube
    // lights don't flare white across the caps from the player's angle.
    roughness: 0.45,
    // Glow from the bulb inside: at rest, and the flash when it fires.
    idle: 0.16,
    flash: 2,
    flashTime: 0.14,
    glassIdle: 0.06,
    glassFlash: 2.4,
    // Parts, as fractions of the bumper's radius and height.
    skirt: {
      outer: 1.3,
      inner: 1.1,
      thickness: 0.0022,
      color: 0x1c1a18
    },
    body: {
      radius: 0.8,
      height: 0.58
    },
    ring: {
      inner: 0.62,
      outer: 0.96,
      thickness: 0.0022,
      rest: 0.46,
      down: 0.16,
      time: 0.07
    },
    cap: {
      radius: 0.98,
      height: 0.34
    }
  },
  // The backglass poster: its sky, horizon, town and title colors, and how
  // bright it is lit from behind.
  backglass: {
    light: 0xd8d0c4,
    skyTop: "#05070f",
    skyMid: "#141a33",
    horizon: "#6a2a14",
    town: "#07070a",
    title: "#fff1d6",
    titleShadow: "#c0391b"
  },
  lamps: {
    // The invasion palette: warm bulb white, warning red, amber and a
    // burnt orange for the shots, uranium green, and the saucers' teal.
    tones: {
      white: 0xfff0d2,
      red: 0xe8462e,
      amber: 0xf2a83a,
      orange: 0xe98a3a,
      green: 0xa8e05a,
      teal: 0x5fd8b0
    },
    // Light added over a lit insert, and how bright the printed plastic is unlit.
    lit: 0.75,
    // White plastic is already near white: its added light is held lower, so
    // a lit white insert doesn't bloom over its own lettering.
    litWhite: 0.38,
    printed: 0.62,
    // Unlit plastic: the tone darkened, center to rim; the black ring's width
    // in keylines.
    unlit: {
      center: 0.62,
      middle: 0.46,
      rim: 0.24
    },
    ring: 1.8,
    // The bulb's light through a lit insert: strength over the bulb and at
    // the rim (the light layer adds the insert's color on top of its plastic).
    falloff: {
      hot: 1,
      rim: 0.4
    },
    // Ladder chase: steps per second across a ladder.
    chaseRate: 2.2,
    blinkRate: 4
  },
  plungerKnob: {
    baseColor: 0x9a0c1c,
    roughness: 0.14,
    alpha: 1,
    radius: 0.019
  },
  shake: {
    maxOffset: 0.01,
    frequency: 22,
    decay: 1.6,
    stackFrom: 0.5,
    kinds: {
      bumper: 0.3,
      sling: 0.25,
      kickback: 0.4,
      jackpot: 0.55,
      superJackpot: 0.8,
      multiball: 0.65,
      knocker: 0.5,
      tiltWarning: 0.7,
      tilt: 1
    },
    nudge: {
      distance: 0.007,
      stiffness: 420,
      damping: 18
    }
  },
  // Ramps: polished stainless sheet, the wall tops rolled into chrome rims,
  // and the steel flap at the entrance.
  rampMetal: {
    sheet: {
      baseColor: 0x969ca5,
      roughness: 0.3,
      metallic: 1
    },
    rim: {
      baseColor: 0xf4f6f9,
      roughness: 0.04,
      metallic: 1
    },
    rimRadius: 0.0016,
    flap: {
      length: 0.014,
      thickness: 0.0008
    }
  },
  // The cabinet inside: black-painted walls, the steel arch guide along the
  // top of the playfield, and chrome mirror blades along the side walls.
  cabinetPaint: {
    baseColor: 0x121214,
    roughness: 0.5,
    metallic: 0,
    clearcoat: {
      factor: 0.3,
      roughness: 0.3
    }
  },
  sideRail: {
    baseColor: 0x4a4f57,
    roughness: 0.32,
    metallic: 1
  },
  archGuide: {
    height: 0.032,
    thickness: 0.004
  },
  mirrorBlade: {
    height: 0.05,
    finish: {
      baseColor: 0x8e949c,
      roughness: 0.16,
      metallic: 1
    }
  },
  // The dot-matrix display's four dot brightnesses, off to full.
  // The dot-matrix shades, off to fully lit; `flat` is used where the tier
  // has no bloom, its lit dots hotter so they still read as self-lit.
  dmd: {
    shades: ["#1c0a02", "#6a2606", "#c24a0c", "#ff7a1e"],
    flat: ["#1c0a02", "#7e3008", "#e0680f", "#ffb552"]
  },
  // Wire rollover switches: how high the wire arches, its thickness and the
  // slot it rises from (meters).
  rollover: {
    rise: 0.007,
    wire: 0.0008,
    slot: 0.0035
  },
  // Star posts: colored plastic, a white rubber ring at ball height (fractions
  // of the post radius), a chrome screw on top; the sling's rubber band radius.
  posts: {
    color: 0xd81f2a,
    alpha: 0.88,
    star: {
      outer: 0.82,
      inner: 0.64
    },
    ring: {
      tube: 0.3,
      height: 0.012
    },
    screw: {
      radius: 0.5,
      height: 0.0018
    },
    band: 0.0024
  },
  // The printed sling plastics: glossy sheet over the art.
  // Each side's art (data/art) and how its sheet is cut. The golem's frame
  // fits the left sling and he breaks out of it; the worker fits the right.
  slingPlastic: {
    roughness: 0.22,
    metallic: 0,
    // Lit from the bulbs underneath, and the flare when the sling kicks.
    glow: 0.55,
    flare: 1.8,
    flareTime: 0.16,
    // Translucent red acrylic: the color at the middle and at the edges.
    tint: ["#e2252e", "#6a0a10"]
  },
  slingKick: {
    travel: 0.003,
    time: 0.06
  },
  light: {
    sky: 0xfff3e0,
    ground: 0x2a2f3a,
    environment: 0.3,
    key: 0xfff2e2,
    keyIntensity: 1.5,
    keyFrom: [0.18, 0.86, 0.48],
    exposure: 1.0
  }
};