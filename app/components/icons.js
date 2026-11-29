import { jsx as _jsx } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: every icon the pen uses, from game-icons.net through react-icons.
// Each name here must also be listed in the react-icons/gi import map entry in index.html.
import { GiPauseButton } from "react-icons/gi";
const size = 22;
export const PauseIcon = () => _jsx(GiPauseButton, {
  size: size,
  "aria-hidden": "true"
});