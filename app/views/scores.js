import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the high-score table for one machine, shown after a game and
// on its own screen from the title, with a newly entered score highlighted.
import { useNavigate, useRouteContext, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { tablesQuery } from "../api/queries.js";
import { Button } from "../components/controls.js";
import { Stack } from "../components/layout.js";
import { StatusBoundary } from "../components/utilities.js";
import { formatScore } from "../lib/utils.js";
import { en as strings } from "../locales/en.js";
import { noScores, useGame } from "../state.js";
import { Room } from "./room.js";
export const HighScoreTable = ({
  tableId,
  highlight
}) => {
  const entries = useGame(s => s.saved.highScores[tableId] ?? noScores);
  if (entries.length === 0) return _jsx("p", {
    className: "status",
    children: strings.scores.empty
  });
  return _jsxs("table", {
    className: "scores",
    children: [_jsx("caption", {
      className: "visually-hidden",
      children: strings.scores.heading
    }), _jsx("thead", {
      children: _jsxs("tr", {
        children: [_jsx("th", {
          scope: "col",
          children: strings.scores.rank
        }), _jsx("th", {
          scope: "col",
          children: strings.scores.initials
        }), _jsx("th", {
          scope: "col",
          className: "scores-number",
          children: strings.scores.score
        }), _jsx("th", {
          scope: "col",
          className: "scores-date",
          children: strings.scores.date
        })]
      })
    }), _jsx("tbody", {
      children: entries.map((entry, i) => _jsxs("tr", {
        className: i === highlight ? "scores-new" : undefined,
        children: [_jsx("td", {
          children: i + 1
        }), _jsx("td", {
          className: "scores-initials",
          children: entry.initials
        }), _jsx("td", {
          className: "scores-number",
          children: formatScore(entry.score)
        }), _jsx("td", {
          className: "scores-date",
          children: entry.date
        })]
      }, `${entry.initials}-${entry.score}-${i}`))
    })]
  });
};
const ScoresBody = () => {
  const {
    table
  } = useSearch({
    from: "/scores"
  });
  const {
    data: tables
  } = useSuspenseQuery(tablesQuery);
  const chosen = tables.find(t => t.id === table) ?? tables[0];
  return _jsx(HighScoreTable, {
    tableId: chosen.id
  });
};
export const ScoresView = () => {
  const navigate = useNavigate();
  const {
    reportError
  } = useRouteContext({
    from: "__root__"
  });
  return _jsxs(Stack, {
    as: "main",
    align: "center",
    justify: "center",
    gap: "loose",
    pad: "loose",
    className: "screen screen-scroll",
    children: [_jsx(Room, {}), _jsx("h1", {
      className: "overlay-heading",
      children: strings.scores.heading
    }), _jsx(StatusBoundary, {
      onError: reportError,
      loading: _jsx("p", {
        className: "status",
        role: "status",
        children: strings.startup.loading
      }),
      failed: (error, retry) => _jsxs(Stack, {
        align: "center",
        gap: "base",
        children: [_jsx("p", {
          className: "status",
          children: error.message
        }), _jsx(Button, {
          onPress: retry,
          children: strings.errors.retry
        })]
      }),
      children: _jsx(ScoresBody, {})
    }), _jsx(Button, {
      tone: "primary",
      onPress: () => navigate({
        to: "/"
      }),
      children: strings.scores.back
    })]
  });
};