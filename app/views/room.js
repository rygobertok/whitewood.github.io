import { jsx as _jsx } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the room behind the title and the high-score screens: the
// same dark room as behind the game (scene.ts), lit by the machine at rest.
import { useEffect, useRef } from "react";
import { tokens } from "../tokens.js";
import { createScene } from "./scene.js";
export const Room = () => {
  const canvas = useRef(null);
  useEffect(() => {
    if (canvas.current === null) return undefined;
    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = createScene(canvas.current, reduced);
    scene.mood(tokens.backdrop.moods.rest);
    return () => scene.destroy();
  }, []);
  return _jsx("canvas", {
    ref: canvas,
    className: "backdrop-light",
    "aria-hidden": "true"
  });
};