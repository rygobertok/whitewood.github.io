/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: one schema per resource served from data/, checking each
// response and supplying its type. Today that is the table definitions.
import { z } from "zod";
const point = z.tuple([z.number(), z.number()]);
const point3 = z.tuple([z.number(), z.number(), z.number()]);
const direction = z.tuple([z.number(), z.number()]);
const id = z.string().min(1);
export const materialSchema = z.enum(["wood", "steel", "rubber", "plastic"]);
export const wallSchema = z.object({
  id,
  points: z.array(point).min(2),
  thickness: z.number().positive(),
  height: z.number().positive(),
  material: materialSchema
});
const placed = z.object({
  id,
  center: point
});
export const tableSchema = z.object({
  id,
  name: z.string().min(1),
  width: z.number().positive(),
  length: z.number().positive(),
  pitchDegrees: z.number().min(0).max(15),
  glassHeight: z.number().positive(),
  walls: z.array(wallSchema),
  posts: z.array(placed).default([]),
  flippers: z.array(z.object({
    id,
    side: z.enum(["left", "right"]),
    pivot: point,
    restDegrees: z.number().optional(),
    upDegrees: z.number().optional()
  })),
  slingshots: z.array(z.object({
    id,
    corners: z.tuple([point, point, point])
  })).default([]),
  bumpers: z.array(placed).default([]),
  rollovers: z.array(placed.extend({
    group: z.enum(["top-lane", "inlane", "outlane"])
  })).default([]),
  dropTargets: z.array(placed.extend({
    bank: id,
    facing: direction
  })).default([]),
  standups: z.array(placed.extend({
    facing: direction
  })).default([]),
  spinners: z.array(placed.extend({
    facing: direction,
    width: z.number().positive()
  })).default([]),
  gates: z.array(z.object({
    id,
    from: point,
    to: point,
    pass: direction
  })).default([]),
  saucers: z.array(placed.extend({
    eject: direction
  })).default([]),
  kickbacks: z.array(placed.extend({
    direction
  })).default([]),
  ramps: z.array(z.object({
    id,
    path: z.array(z.tuple([z.number(), z.number(), z.number()])).min(2),
    width: z.number().positive(),
    wallHeight: z.number().positive(),
    switchAt: z.number().min(0).max(1),
    wireFrom: z.number().int().nonnegative().optional()
  })).default([]),
  doors: z.array(placed.extend({
    facing: direction,
    width: z.number().positive()
  })).default([]),
  // An elevated lock: the feed saucer's up-kicker lifts balls into its slots;
  // tipped, it pours them out along `pour` (points as [x, z, y], from the slot).
  crucible: z.object({
    id,
    center: point,
    floor: z.number().positive(),
    slots: z.array(z.number()).min(1),
    feed: id,
    pour: z.array(point3).min(1),
    release: direction
  }).optional(),
  // A gate on a ramp that, when energized, takes the ball down a chute
  // (points as [x, z, y]) and drops it into a saucer.
  diverters: z.array(z.object({
    id,
    ramp: id,
    at: point3,
    chute: z.array(point3).min(2)
  })).default([]),
  magnets: z.array(placed.extend({
    kind: z.enum(["field"]),
    radius: z.number().positive(),
    strength: z.number().positive()
  })).default([]),
  lamps: z.array(placed.extend({
    shape: z.enum(["circle", "arrow", "arch"]),
    size: z.number().positive(),
    pointing: direction.optional(),
    // Printed inside the insert.
    text: z.string().optional(),
    tone: z.enum(["white", "red", "amber", "orange", "green", "teal"]),
    // A ladder insert: shows the state of the insert it follows, and
    // chases toward it (step 1, 2... further from the shot) when it blinks.
    follows: z.string().optional(),
    step: z.number().int().nonnegative().optional()
  })).default([]),
  drain: z.object({
    from: point,
    to: point
  }),
  launch: point
});
export const tablesSchema = z.array(tableSchema).min(1);
// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------
export const shotSchema = z.enum(["sling", "bumper", "spin", "orbit", "topLane", "inlane", "outlane", "door", "standup", "standupSet", "deadEnd", "pit", "scoop", "ramp", "leftRamp", "rightRamp"]);
const points = z.number().int().nonnegative();
const seconds = z.number().nonnegative();
export const modeSchema = z.object({
  id,
  name: z.string().min(1),
  kind: z.enum(["timed", "count"]),
  seconds,
  shots: z.array(shotSchema).min(1),
  goal: z.number().int().positive(),
  perShot: points,
  complete: points,
  distinct: z.boolean().default(false)
});
export const rulesSchema = z.object({
  table: id,
  scores: z.record(shotSchema, points),
  ballSave: seconds,
  skillShot: z.object({
    window: seconds,
    award: points
  }),
  combo: z.object({
    window: seconds,
    award: points
  }),
  bonus: z.object({
    perTarget: points,
    perRamp: points,
    perOrbit: points,
    perSpin: points,
    maxMultiplier: z.number().int().min(1),
    countdown: seconds
  }),
  orbit: z.object({
    minSpeed: z.number().nonnegative(),
    cooldown: seconds
  }),
  door: z.object({
    id,
    hits: z.number().int().positive()
  }),
  standups: z.object({
    ids: z.array(id).min(1)
  }),
  saucers: z.object({
    pit: id,
    scoop: id
  }),
  deadEnd: id,
  extraBall: z.object({
    sets: z.number().int().positive()
  }),
  locks: z.object({
    needed: z.number().int().positive()
  }),
  multiball: z.object({
    balls: z.number().int().min(2),
    ballSave: seconds,
    jackpot: points,
    jackpotStep: points,
    superAfter: z.number().int().positive(),
    superJackpot: points
  }),
  modeLight: z.object({
    ramps: z.number().int().positive()
  }),
  modes: z.array(modeSchema).min(1),
  wizard: z.object({
    id,
    name: z.string().min(1),
    seconds,
    shots: z.array(shotSchema).min(1),
    perShot: points,
    balls: z.number().int().min(1)
  }),
  tilt: z.object({
    warnings: z.number().int().nonnegative(),
    threshold: z.number().positive(),
    decay: z.number().nonnegative(),
    nudge: z.number().positive()
  })
});