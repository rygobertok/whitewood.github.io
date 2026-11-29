import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the title screen is the machine itself, standing in attract
// mode as it does between games: its lamps running their show, the saucers
// and wall lamps alive, the backbox display cycling its name, PRESS START
// and the high score, its light on the dark room around it. Over it, set
// like a 1950s picture-house bill, the name, the top score on this device
// and the way in: Start (or the plunger key) begins a game on this same
// table, with no second load. While the table loads, the bill shows over the
// dark room.
import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { Button } from "../components/controls.js";
import { Box, Stack } from "../components/layout.js";
import { StatusBoundary } from "../components/utilities.js";
import { formatScore } from "../lib/utils.js";
import { en as strings } from "../locales/en.js";
import { useGame } from "../state.js";
import { Room } from "./room.js";
import { PlayTable, TableResources } from "./play.js";
const TitleBill = ({
  begin
}) => {
  const navigate = useNavigate();
  const best = useGame(s => Math.max(0, ...Object.values(s.saved.highScores).map(list => list[0]?.score ?? 0)));
  return _jsxs(Stack, {
    align: "center",
    justify: "center",
    gap: "loose",
    pad: "loose",
    className: "title-panel",
    children: [_jsxs("hgroup", {
      className: "title-bill",
      children: [_jsx("p", {
        className: "title-kicker",
        children: strings.title.kicker
      }), _jsx("h1", {
        className: "title-name",
        children: strings.title.name
      })]
    }), best > 0 && _jsxs(Box, {
      className: "readout readout-dmd",
      label: strings.title.best,
      children: [_jsx("span", {
        className: "readout-label",
        children: strings.title.best
      }), _jsx("span", {
        className: "readout-value",
        children: formatScore(best)
      })]
    }), begin === null ? _jsx("p", {
      className: "status",
      role: "status",
      children: strings.startup.loading
    }) : _jsx(Button, {
      tone: "primary",
      onPress: begin,
      children: strings.title.play
    }), _jsxs(Stack, {
      direction: "row",
      gap: "base",
      children: [_jsx(Button, {
        onPress: () => navigate({
          to: "/scores",
          search: {}
        }),
        children: strings.title.scores
      }), _jsx(Button, {
        onPress: () => navigate({
          to: "/settings",
          search: {}
        }),
        children: strings.title.settings
      })]
    })]
  });
};
export const TitleView = () => {
  const {
    reportError
  } = useRouteContext({
    from: "__root__"
  });
  const loading = _jsxs(_Fragment, {
    children: [_jsx(Room, {}), _jsx(TitleBill, {
      begin: null
    })]
  });
  return _jsx("main", {
    className: "screen title-screen",
    children: _jsx(StatusBoundary, {
      onError: reportError,
      loading: loading,
      failed: () => loading,
      children: _jsx(TableResources, {
        children: (table, rules) => _jsx(PlayTable, {
          table: table,
          rules: rules,
          attract: true,
          title: begin => _jsx(TitleBill, {
            begin: begin
          })
        })
      })
    })
  });
};