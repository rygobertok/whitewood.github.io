import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the play screen: the table, its HUD, callouts, bonus count,
// pause overlay and the settings panel opened from pause.
import { CheatPanel, cheatMode } from "./cheats.js";
import { useEffect, useRef, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate, useRouteContext, useSearch } from "@tanstack/react-router";
import { rulesQuery, tablesQuery } from "../api/queries.js";
import { Button, IconButton } from "../components/controls.js";
import { PauseIcon } from "../components/icons.js";
import { Overlay, Stack } from "../components/layout.js";
import { StatusBoundary } from "../components/utilities.js";
import { startGame } from "../game/index.js";
import { formatScore } from "../lib/utils.js";
import { keyName } from "../components/input.js";
import { bindingsFor } from "../game/input.js";
import { en as strings } from "../locales/en.js";
import { useGame } from "../state.js";
import { Backdrop } from "./backdrop.js";
import { SettingsPanel } from "./settings.js";
const hintDuration = 6000;
// ---------------------------------------------------------------------------
// Play: HUD, callouts, bonus
// ---------------------------------------------------------------------------
// The score and the game's state live on the backbox display; the HUD keeps the pause button.
const HudBar = ({
  onPause
}) => _jsx(Stack, {
  as: "header",
  direction: "row",
  justify: "end",
  align: "start",
  pad: "base",
  className: "hud",
  children: _jsx(IconButton, {
    onPress: onPause,
    label: strings.play.pause,
    children: _jsx(PauseIcon, {})
  })
});
const FrameReadout = () => {
  const on = useGame(s => s.saved.settings.frameReadout);
  const stats = useGame(s => s.stats);
  if (!on || stats === null) return null;
  return _jsx("p", {
    className: "frame-readout",
    "aria-hidden": "true",
    children: strings.play.readout(stats.fps, stats.ms, stats.tier, stats.auto)
  });
};
const TouchHints = () => {
  const seen = useGame(s => s.saved.hintsSeen);
  const ball = useGame(s => s.hud?.ball ?? 0);
  const phase = useGame(s => s.hud?.phase);
  const layout = useGame(s => s.saved.settings.touchLayout);
  const markHintsSeen = useGame(s => s.markHintsSeen);
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);
  useEffect(() => {
    if (seen || !touch || phase !== "playing") return undefined;
    const timer = window.setTimeout(markHintsSeen, hintDuration);
    return () => window.clearTimeout(timer);
  }, [seen, touch, phase, markHintsSeen]);
  if (seen || !touch || ball !== 1) return null;
  const launchSide = layout === "left-handed" ? "left" : "right";
  return _jsxs("div", {
    className: "hints",
    "aria-hidden": "true",
    children: [_jsx("p", {
      className: "hint hint-nudge",
      children: strings.hints.nudge
    }), _jsxs("p", {
      className: "hint hint-left",
      children: [strings.hints.flip, launchSide === "left" && phase === "plunger" && _jsx("span", {
        children: strings.hints.launch
      })]
    }), _jsxs("p", {
      className: "hint hint-right",
      children: [strings.hints.flip, launchSide === "right" && phase === "plunger" && _jsx("span", {
        children: strings.hints.launch
      })]
    })]
  });
};
// The controls on the first ball for keyboard players, printed like the
// apron's instruction cards, beside the cabinet. They show the player's own
// bindings and go once the first ball is in play, as the touch hints do.
const KeyHints = () => {
  const seen = useGame(s => s.saved.hintsSeen);
  const ball = useGame(s => s.hud?.ball ?? 0);
  const phase = useGame(s => s.hud?.phase);
  const settings = useGame(s => s.saved.settings);
  const markHintsSeen = useGame(s => s.markHintsSeen);
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);
  useEffect(() => {
    if (seen || touch || phase !== "playing") return undefined;
    const timer = window.setTimeout(markHintsSeen, hintDuration);
    return () => window.clearTimeout(timer);
  }, [seen, touch, phase, markHintsSeen]);
  if (seen || touch || ball !== 1) return null;
  const keys = (actions, most = 2) => actions.flatMap(action => bindingsFor(settings, action).slice(0, most)).map(code => _jsx("kbd", {
    children: keyName(code)
  }, code));
  const rows = [[strings.hints.keys.leftFlipper, keys(["leftFlipper"])], [strings.hints.keys.rightFlipper, keys(["rightFlipper"])], [strings.hints.keys.plunger, keys(["plunger"], 1)], [strings.hints.keys.nudge, keys(["nudgeLeft", "nudgeRight", "nudgeUp"], 1)], [strings.hints.keys.pause, keys(["pause"], 1)]];
  return _jsxs("aside", {
    className: "key-hints",
    "aria-label": strings.hints.keys.heading,
    children: [_jsx("h2", {
      className: "key-hints-heading",
      children: strings.hints.keys.heading
    }), _jsx("dl", {
      children: rows.map(([label, caps]) => _jsxs("div", {
        className: "key-hint",
        children: [_jsx("dt", {
          children: caps
        }), _jsx("dd", {
          children: label
        })]
      }, label))
    })]
  });
};
const BonusCount = () => {
  const bonus = useGame(s => s.hud?.phase === "bonus" ? s.hud.bonus : null);
  if (bonus === null) return null;
  return _jsxs("section", {
    className: "bonus visually-hidden",
    "aria-label": strings.bonus.heading,
    children: [_jsx("h2", {
      className: "bonus-heading",
      children: strings.bonus.heading
    }), bonus.total === 0 && bonus.lines.every(l => l.count === 0) ? null : _jsx("dl", {
      className: "bonus-lines",
      children: bonus.lines.filter(line => line.count > 0).map(line => _jsxs("div", {
        className: "bonus-line",
        children: [_jsxs("dt", {
          children: [strings.bonus[line.label], " ", _jsx("span", {
            className: "bonus-count",
            children: line.count
          })]
        }), _jsx("dd", {
          children: formatScore(line.value)
        })]
      }, line.label))
    }), bonus.multiplier > 1 && _jsx("p", {
      className: "bonus-multiplier",
      children: strings.bonus.multiplier(bonus.multiplier)
    }), _jsxs("p", {
      className: "bonus-total",
      children: [bonus.total === 0 && bonus.lines.some(l => l.count > 0) ? strings.bonus.tilted : strings.bonus.total, " ", _jsx("strong", {
        children: formatScore(bonus.total)
      })]
    })]
  });
};
// ---------------------------------------------------------------------------
// Play: table and pause
// ---------------------------------------------------------------------------
export const PlayTable = ({
  table,
  rules,
  attract = false,
  title
}) => {
  const host = useRef(null);
  const [game, setGame] = useState(null);
  const phase = useGame(s => s.phase);
  const navigate = useNavigate();
  useEffect(() => {
    const element = host.current;
    if (element === null) return undefined;
    const pending = startGame(element, table, rules, {
      attract
    }).then(created => {
      setGame(created);
      return created;
    });
    return () => {
      pending.then(created => created.destroy());
    };
  }, [table, rules, attract]);
  useEffect(() => {
    if (phase === "over") navigate({
      to: "/results",
      search: {
        table: table.id
      }
    });
  }, [phase, navigate, table.id]);
  // The panel lives in the search of whichever screen holds the table: the
  // title (between games and during a game begun there) or play.
  const {
    panel,
    advanced
  } = useSearch({
    strict: false
  });
  const openPanel = next => navigate({
    to: ".",
    search: prev => ({
      ...prev,
      panel: next,
      advanced: undefined
    }),
    replace: true
  });
  const idle = phase === "idle";
  useEffect(() => {
    if (game !== null && panel === "settings") game.pause();
  }, [game, panel]);
  return _jsxs("div", {
    className: "table",
    children: [_jsx(Backdrop, {}), _jsx("div", {
      ref: host,
      className: "table-canvas",
      onContextMenu: event => event.preventDefault()
    }), game !== null && !idle && _jsx(HudBar, {
      onPause: game.pause
    }), game !== null && !idle && cheatMode() && _jsx(CheatPanel, {
      onCheat: game.cheat
    }), attract && idle && title?.(() => game?.begin()), _jsx(TouchHints, {}), _jsx(KeyHints, {}), _jsx(FrameReadout, {}), _jsx(BonusCount, {}), game !== null && phase === "paused" && panel !== "settings" && _jsxs(Overlay, {
      label: strings.pause.heading,
      children: [_jsx("h2", {
        className: "overlay-heading",
        children: strings.pause.heading
      }), _jsxs(Stack, {
        gap: "base",
        align: "stretch",
        className: "menu-column",
        children: [_jsx(Button, {
          tone: "primary",
          onPress: game.resume,
          children: strings.pause.resume
        }), _jsx(Button, {
          onPress: game.restart,
          children: strings.pause.restart
        }), _jsx(Button, {
          onPress: () => openPanel("settings"),
          children: strings.pause.settings
        }), _jsx(Button, {
          onPress: () => attract ? game.quit() : navigate({
            to: "/"
          }),
          children: strings.pause.quit
        })]
      })]
    }), game !== null && phase === "paused" && panel === "settings" && _jsx("div", {
      className: "overlay overlay-scroll",
      children: _jsx(SettingsPanel, {
        advanced: advanced === true,
        onAdvanced: open => navigate({
          to: ".",
          search: prev => ({
            ...prev,
            advanced: open || undefined
          }),
          replace: true
        }),
        onDone: () => openPanel(undefined)
      })
    })]
  });
};
// The table and rules, loaded; for the title too.
export const TableResources = ({
  children
}) => {
  const {
    table: requested
  } = useSearch({
    strict: false
  });
  const {
    data: tables
  } = useSuspenseQuery(tablesQuery);
  const {
    data: rules
  } = useSuspenseQuery(rulesQuery);
  const table = tables.find(t => t.id === requested) ?? tables[0];
  return _jsx(_Fragment, {
    children: children(table, rules)
  });
};
const PlayResources = () => {
  const {
    table: requested
  } = useSearch({
    from: "/play"
  });
  const {
    data: tables
  } = useSuspenseQuery(tablesQuery);
  const {
    data: rules
  } = useSuspenseQuery(rulesQuery);
  const table = tables.find(t => t.id === requested) ?? tables[0];
  return _jsx(PlayTable, {
    table: table,
    rules: rules
  });
};
export const PlayView = () => {
  const {
    reportError
  } = useRouteContext({
    from: "__root__"
  });
  return _jsx("main", {
    className: "screen",
    children: _jsx(StatusBoundary, {
      onError: reportError,
      loading: _jsx("p", {
        className: "status",
        role: "status",
        children: strings.startup.loading
      }),
      failed: (error, retry) => _jsxs(Overlay, {
        label: strings.errors.heading,
        children: [_jsx("h2", {
          className: "overlay-heading",
          children: strings.errors.heading
        }), _jsx("p", {
          className: "status",
          children: error.message
        }), _jsx(Button, {
          tone: "primary",
          onPress: retry,
          children: strings.errors.retry
        })]
      }),
      children: _jsx(PlayResources, {})
    })
  });
};