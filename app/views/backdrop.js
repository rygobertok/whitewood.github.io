import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the room behind the machine, lit by the machine: its light
// takes the mood's tint (rest, each mode, multiball, the wizard mode, tilt,
// bonus), brightens with the heat that scoring stokes and flashes on big
// moments. It also carries, for screen readers, the score, the ball, the
// multiplier, the running mode, jackpots and every callout.
import { useEffect, useRef } from "react";
import { formatScore } from "../lib/utils.js";
import { en as strings } from "../locales/en.js";
import { useGame } from "../state.js";
import { tokens } from "../tokens.js";
import { heatAfter, moodOf } from "./mood.js";
import { createScene } from "./scene.js";
const calloutDuration = 2200;
const varsFor = mood => {
  const spec = tokens.backdrop.moods[mood];
  return {
    "--bd-top": spec.top,
    "--bd-bottom": spec.bottom,
    "--bd-glow": spec.glow,
    "--bd-accent": spec.accent,
    "--bd-pulse": `${spec.pulse}s`
  };
};
// Big moments flash the room; the size sets how bright.
const burstFor = {
  jackpot: 60,
  superJackpot: 160,
  multiball: 140,
  wizard: 200,
  ballLocked: 50,
  doorOpen: 40,
  modeStart: 70,
  modeComplete: 120,
  extraBall: 90,
  skillShot: 60,
  combo: 30,
  deadEnd: 40,
  bonusX: 30,
  standupsComplete: 40
};
const useReduced = () => {
  const setting = useGame(s => s.saved.settings.reducedMotion);
  return setting === "on" ? true : setting === "off" ? false : matchMedia("(prefers-reduced-motion: reduce)").matches;
};
// The score rolls up to its new value instead of jumping.
const RollingScore = ({
  score
}) => {
  const node = useRef(null);
  const shown = useRef(score);
  useEffect(() => {
    const from = shown.current;
    const start = performance.now();
    const length = Math.min(700, 180 + Math.log10(1 + Math.abs(score - from)) * 110);
    const frame = {
      id: 0
    };
    const step = now => {
      const t = Math.min(1, (now - start) / length);
      const eased = 1 - (1 - t) ** 3;
      shown.current = Math.round(from + (score - from) * eased);
      if (node.current !== null) node.current.textContent = formatScore(shown.current);
      if (t < 1) frame.id = requestAnimationFrame(step);
    };
    frame.id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.id);
  }, [score]);
  return _jsx("span", {
    ref: node,
    className: "board-score-value",
    children: formatScore(shown.current)
  });
};
const BallPips = ({
  ball,
  of,
  extra
}) => _jsxs("div", {
  className: "board-balls",
  "aria-label": `${strings.play.ball} ${ball}`,
  children: [_jsx("span", {
    className: "board-label",
    children: strings.play.ball
  }), _jsxs("span", {
    className: "board-pips",
    children: [Array.from({
      length: of
    }, (_, i) => _jsx("span", {
      className: `board-pip${i + 1 < ball ? " board-pip-spent" : i + 1 === ball ? " board-pip-live" : ""}`
    }, i)), extra > 0 && _jsxs("span", {
      className: "board-extra",
      children: ["+", extra]
    })]
  })]
});
const ModeCard = ({
  mode
}) => {
  const counted = mode.goal < Number.MAX_SAFE_INTEGER;
  return _jsxs("div", {
    className: "board-mode",
    children: [_jsx("span", {
      className: "board-label",
      children: strings.backdrop.mode
    }), _jsx("span", {
      className: "board-mode-name",
      children: mode.name
    }), _jsxs("span", {
      className: "board-mode-row",
      children: [mode.remaining !== null && _jsx("span", {
        className: "board-mode-timer",
        children: Math.ceil(mode.remaining)
      }), counted && _jsx("span", {
        className: "board-mode-progress",
        children: strings.play.progress(mode.progress, mode.goal)
      })]
    }), counted && _jsx("span", {
      className: "board-mode-bar",
      children: _jsx("span", {
        className: "board-mode-fill",
        style: {
          inlineSize: `${100 * mode.progress / mode.goal}%`
        }
      })
    })]
  }, mode.name);
};
const CalloutWord = ({
  callout
}) => {
  const dismiss = useGame(s => s.dismiss);
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(callout.id), calloutDuration);
    return () => window.clearTimeout(timer);
  }, [callout.id, dismiss]);
  const value = callout.value === undefined ? "" : formatScore(callout.value);
  const text = strings.callouts[callout.key](value, callout.name ?? "");
  const [head, tail] = text.split(" · ");
  // Sentences without a value read as a line, not a headline.
  const long = tail === undefined && head.length > 16;
  return _jsxs("p", {
    className: `board-callout board-callout-${callout.key}${long ? " board-callout-long" : ""}`,
    children: [_jsx("span", {
      className: "board-callout-head",
      children: head
    }), tail !== undefined && _jsx("span", {
      className: "board-callout-tail",
      children: tail
    })]
  });
};
export const Backdrop = () => {
  const hud = useGame(s => s.hud);
  const callouts = useGame(s => s.callouts);
  const balls = useGame(s => s.saved.settings.ballsPerGame);
  const reduced = useReduced();
  const canvas = useRef(null);
  const scene = useRef(null);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const mood = moodOf(hud);
  // The light lives for the screen's lifetime.
  useEffect(() => {
    if (canvas.current === null) return undefined;
    const made = createScene(canvas.current, () => reducedRef.current);
    scene.current = made;
    return () => made.destroy();
  }, []);
  useEffect(() => {
    scene.current?.mood(tokens.backdrop.moods[mood]);
  }, [mood]);
  // Heat: scoring stokes it, time cools it.
  useEffect(() => {
    const state = {
      heat: 0,
      score: useGame.getState().hud?.score ?? 0,
      last: performance.now(),
      frame: 0
    };
    const tick = now => {
      state.frame = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - state.last) / 1000);
      state.last = now;
      const score = useGame.getState().hud?.score ?? 0;
      const gain = Math.max(0, score - state.score);
      state.score = score;
      state.heat = heatAfter(state.heat, gain, dt);
      scene.current?.heat(state.heat);
    };
    state.frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(state.frame);
  }, []);
  // Flashes on big callouts.
  const seen = useRef(new Set());
  useEffect(() => {
    callouts.filter(c => !seen.current.has(c.id)).forEach(c => {
      seen.current.add(c.id);
      const count = burstFor[c.key];
      if (count !== undefined) scene.current?.burst(count);
      // A ball loaded into the launcher strobes the flashers.
      if (c.key === "ballLocked") scene.current?.alert(3.5);
    });
  }, [callouts]);
  const playing = hud !== null && hud.phase !== "over";
  return _jsxs("div", {
    className: `backdrop backdrop-${mood}${reduced ? " backdrop-still" : ""}`,
    style: varsFor(mood),
    "aria-hidden": !playing,
    children: [_jsx("canvas", {
      ref: canvas,
      className: "backdrop-light"
    }), playing && _jsxs("div", {
      className: "board board-hidden",
      children: [_jsxs("section", {
        className: "board-left",
        "aria-label": strings.play.score,
        children: [_jsx("span", {
          className: "board-label",
          children: strings.play.score
        }), _jsx(RollingScore, {
          score: hud.score
        }), _jsxs("div", {
          className: "board-row",
          children: [_jsx(BallPips, {
            ball: hud.ball,
            of: balls,
            extra: hud.extraBalls
          }), hud.multiplier > 1 && _jsxs("span", {
            className: "board-multiplier",
            children: ["\u00D7", hud.multiplier]
          }, hud.multiplier)]
        })]
      }), _jsxs("section", {
        className: "board-right",
        children: [hud.mode !== null && _jsx(ModeCard, {
          mode: hud.mode
        }), hud.multiball && _jsxs("div", {
          className: "board-jackpot",
          children: [_jsx("span", {
            className: "board-label",
            children: strings.play.jackpot
          }), _jsx("span", {
            className: "board-jackpot-value",
            children: formatScore(hud.jackpot)
          })]
        }), hud.tilted && _jsx("p", {
          className: "board-tilt",
          children: strings.play.tilted
        }), !hud.tilted && hud.tiltWarnings > 0 && _jsx("p", {
          className: "board-warning",
          children: strings.play.warnings(hud.tiltWarnings)
        }, hud.tiltWarnings), _jsx("div", {
          className: "board-callouts",
          role: "status",
          "aria-live": "polite",
          children: callouts.slice(-2).map(c => _jsx(CalloutWord, {
            callout: c
          }, c.id))
        })]
      })]
    })]
  });
};