import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: cheat mode for testing. With `cheat` in the page's query
// string (for example /pinball/?cheat), a small panel lists shortcuts that
// jump the rules to a moment (multiball, jackpots, modes, extra balls) so a
// change to sound, lights or the display can be seen at once. Each has a
// key: 1 to 9, 0, minus and equals.
import { useEffect } from "react";
import { cheats } from "../game/rules/engine.js";
import { en as strings } from "../locales/en.js";
const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="];
export const cheatMode = () => {
  const hashQuery = window.location.hash.split("?")[1] ?? "";
  return new URLSearchParams(window.location.search).has("cheat") || new URLSearchParams(hashQuery).has("cheat");
};
export const CheatPanel = ({
  onCheat
}) => {
  useEffect(() => {
    const down = event => {
      const index = keys.indexOf(event.key);
      if (index < 0 || index >= cheats.length) return;
      event.preventDefault();
      onCheat(cheats[index]);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [onCheat]);
  return _jsxs("aside", {
    className: "cheats",
    "aria-label": strings.cheat.heading,
    children: [_jsx("h2", {
      className: "cheats-heading",
      children: strings.cheat.heading
    }), cheats.map((kind, i) => _jsxs("button", {
      type: "button",
      className: "cheats-button",
      onClick: () => onCheat(kind),
      children: [_jsx("kbd", {
        children: keys[i]
      }), strings.cheat.labels[kind]]
    }, kind))]
  });
};