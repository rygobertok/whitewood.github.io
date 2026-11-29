import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the game-over screen: the final score, initials entry when it
// makes this machine's top ten, then the high-score table with the new entry marked.
import { useState } from "react";
import { Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "../components/controls.js";
import { Box, Stack } from "../components/layout.js";
import { formatScore } from "../lib/utils.js";
import { en as strings } from "../locales/en.js";
import { noScores, useGame } from "../state.js";
import { HighScoreTable } from "./scores.js";
import { Room } from "./room.js";
const clean = text => text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
const InitialsEntry = ({
  rank,
  onSave
}) => {
  const last = useGame(s => s.saved.lastInitials);
  const [initials, setInitials] = useState(clean(last));
  const submit = event => {
    event.preventDefault();
    if (initials.length > 0) onSave(initials);
  };
  return _jsxs("form", {
    className: "initials",
    onSubmit: submit,
    children: [_jsx("h2", {
      className: "overlay-heading",
      children: strings.entry.heading
    }), _jsx("p", {
      className: "status",
      children: strings.entry.rank(rank)
    }), _jsxs("label", {
      className: "initials-field",
      children: [_jsx("span", {
        className: "choice-label",
        children: strings.entry.label
      }), _jsx("input", {
        className: "initials-input",
        value: initials,
        maxLength: 3,
        autoComplete: "off",
        autoCapitalize: "characters",
        spellCheck: false,
        inputMode: "text",
        "aria-describedby": "initials-hint",
        onChange: event => setInitials(clean(event.target.value)),
        ref: node => node?.focus()
      }), _jsx("span", {
        id: "initials-hint",
        className: "field-hint",
        children: strings.entry.hint
      })]
    }), _jsx("button", {
      type: "submit",
      className: "button button-primary",
      disabled: initials.length === 0,
      children: strings.entry.save
    })]
  });
};
export const ResultsView = () => {
  const finished = useGame(s => s.finalScore !== null);
  // Reached with no game just ended (a bookmark, a reload): nothing to show,
  // so back to the title.
  return finished ? _jsx(GameOver, {}) : _jsx(Navigate, {
    to: "/"
  });
};
const GameOver = () => {
  const {
    table
  } = useSearch({
    from: "/results"
  });
  const tableId = table ?? "";
  const score = useGame(s => s.finalScore ?? 0);
  const qualifies = useGame(s => s.qualifies(tableId, score));
  const entries = useGame(s => s.saved.highScores[tableId] ?? noScores);
  const addHighScore = useGame(s => s.addHighScore);
  const [saved, setSaved] = useState(null);
  const navigate = useNavigate();
  const rank = entries.filter(e => e.score >= score).length + 1;
  const entering = qualifies && saved === null && tableId !== "";
  return _jsxs(Stack, {
    as: "main",
    align: "center",
    justify: "center",
    gap: "loose",
    pad: "loose",
    className: "screen screen-scroll",
    children: [_jsx(Room, {}), _jsx("h1", {
      className: "overlay-heading",
      children: strings.results.heading
    }), _jsxs(Box, {
      className: "readout readout-dmd",
      label: strings.results.finalScore,
      children: [_jsx("span", {
        className: "readout-label",
        children: strings.results.finalScore
      }), _jsx("span", {
        className: "readout-value readout-final",
        children: formatScore(score)
      })]
    }), entering ? _jsx(InitialsEntry, {
      rank: rank,
      onSave: initials => setSaved(addHighScore(tableId, initials, score))
    }) : _jsxs(_Fragment, {
      children: [tableId !== "" && _jsx(HighScoreTable, {
        tableId: tableId,
        highlight: saved ?? undefined
      }), _jsx(Button, {
        tone: "primary",
        onPress: () => navigate({
          to: "/play",
          search: {
            table
          }
        }),
        children: strings.results.again
      }), _jsx(Button, {
        onPress: () => navigate({
          to: "/"
        }),
        children: strings.results.title
      })]
    })]
  });
};