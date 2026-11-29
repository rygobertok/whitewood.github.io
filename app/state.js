/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the store both the game and the screens read: phase, the HUD
// snapshot and callouts from the rules, settings, and high-score tables kept in localStorage.
import { create } from "zustand";
import { migrateLegacy, savedSchema, defaultSettings } from "./schemas.js";
// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
const storageKey = "pinball:v2";
const legacyKey = "pinball:v1";
const tableSize = 10;
const today = () => new Date().toISOString().slice(0, 10);
// A table with no scores yet. One shared array, so a selector that falls
// back to it returns the same value every time: a fresh `[]` would read as a
// change on every render and loop until React gives up.
export const noScores = [];
const empty = {
  version: 2,
  highScores: {},
  hintsSeen: false,
  lastInitials: "",
  settings: defaultSettings
};
const read = key => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};
const load = () => {
  const current = savedSchema.safeParse(read(storageKey));
  if (current.success) return current.data;
  return migrateLegacy(read(legacyKey), today()) ?? empty;
};
const persist = saved => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
    return saved;
  } catch {
    return saved;
  }
};
const ranked = entries => [...entries].sort((a, b) => b.score - a.score).slice(0, tableSize);
// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
const counter = {
  next: 1
};
export const useGame = create()((set, get) => ({
  phase: "idle",
  hud: null,
  finalScore: null,
  callouts: [],
  stats: null,
  saved: load(),
  setPhase: phase => set({
    phase
  }),
  finish: score => set({
    finalScore: score,
    phase: "over"
  }),
  setHud: hud => set({
    hud
  }),
  setStats: stats => set({
    stats
  }),
  announce: callouts => {
    if (callouts.length === 0) return;
    const added = callouts.map(c => ({
      ...c,
      id: counter.next += 1
    }));
    set({
      callouts: [...get().callouts, ...added].slice(-3)
    });
  },
  dismiss: id => set({
    callouts: get().callouts.filter(c => c.id !== id)
  }),
  reset: () => set({
    phase: "idle",
    hud: null,
    callouts: []
  }),
  qualifies: (tableId, score) => {
    const entries = get().saved.highScores[tableId] ?? [];
    return score > 0 && (entries.length < tableSize || score > entries[entries.length - 1].score);
  },
  addHighScore: (tableId, initials, score) => {
    const {
      saved
    } = get();
    const entry = {
      initials,
      score,
      date: today()
    };
    const entries = ranked([...(saved.highScores[tableId] ?? []), entry]);
    set({
      saved: persist({
        ...saved,
        lastInitials: initials,
        highScores: {
          ...saved.highScores,
          [tableId]: entries
        }
      })
    });
    return entries.indexOf(entry);
  },
  resetHighScores: () => {
    const {
      saved
    } = get();
    set({
      saved: persist({
        ...saved,
        highScores: {}
      })
    });
  },
  markHintsSeen: () => {
    const {
      saved
    } = get();
    if (!saved.hintsSeen) set({
      saved: persist({
        ...saved,
        hintsSeen: true
      })
    });
  },
  setSettings: settings => {
    const {
      saved
    } = get();
    set({
      saved: persist({
        ...saved,
        settings: {
          ...saved.settings,
          ...settings
        }
      })
    });
  }
}));