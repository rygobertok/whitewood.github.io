/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: maps keys and touches to game actions from the current bindings.
// Touch: lower left and right hold the flippers (and drag the plunger); a swipe in the upper area nudges.
import { config } from "../config.js";
export const bindingsFor = (settings, action) => settings.bindings[action] ?? [...config.bindings[action]];
const actions = Object.keys(config.bindings);
export const createInput = (host, bindings, handlers) => {
  const keys = new Set();
  const pointers = new Map();
  const held = new Set();
  const gesture = {
    done: false
  };
  const {
    swipeZone,
    swipeDistance,
    swipeTime
  } = config.touch;
  const first = () => {
    if (gesture.done) return;
    gesture.done = true;
    handlers.onFirstGesture();
  };
  const refresh = () => {
    const touching = [...pointers.values()].flatMap(p => p.action === null ? [] : [p.action]);
    const now = new Set([...keys, ...touching]);
    actions.forEach(action => {
      if (now.has(action) && !held.has(action)) {
        held.add(action);
        handlers.onPress(action);
      }
      if (!now.has(action) && held.has(action)) {
        held.delete(action);
        handlers.onRelease(action);
      }
    });
  };
  const set = (action, down) => {
    if (down) keys.add(action);else keys.delete(action);
    refresh();
  };
  const key = down => event => {
    const action = actions.find(a => bindings(a).includes(event.code));
    if (action === undefined || event.repeat) return;
    event.preventDefault();
    if (down) first();
    set(action, down);
  };
  const keydown = key(true);
  const keyup = key(false);
  const pointerdown = event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    first();
    const rect = host.getBoundingClientRect();
    const inSwipeZone = event.pointerType !== "mouse" && event.clientY < rect.top + rect.height * swipeZone;
    const side = event.clientX < rect.left + rect.width / 2 ? "leftFlipper" : "rightFlipper";
    pointers.set(event.pointerId, {
      action: inSwipeZone ? null : side,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      swiped: false
    });
    refresh();
  };
  const pointermove = event => {
    const pointer = pointers.get(event.pointerId);
    if (pointer === undefined) return;
    const rect = host.getBoundingClientRect();
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (pointer.action !== null) {
      handlers.onDrag(pointer.action, Math.max(0, dy) / rect.height);
      return;
    }
    if (pointer.swiped || event.timeStamp - pointer.time > swipeTime) return;
    if (Math.hypot(dx, dy) < swipeDistance * rect.width) return;
    pointer.swiped = true;
    const length = Math.hypot(dx, dy);
    handlers.onSwipe(dx / length, dy / length);
  };
  const pointerup = event => {
    pointers.delete(event.pointerId);
    refresh();
  };
  const releaseAll = () => {
    keys.clear();
    pointers.clear();
    refresh();
  };
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", releaseAll);
  host.addEventListener("pointerdown", pointerdown);
  window.addEventListener("pointermove", pointermove);
  window.addEventListener("pointerup", pointerup);
  window.addEventListener("pointercancel", pointerup);
  return {
    isDown: action => held.has(action),
    set,
    destroy: () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", releaseAll);
      host.removeEventListener("pointerdown", pointerdown);
      window.removeEventListener("pointermove", pointermove);
      window.removeEventListener("pointerup", pointerup);
      window.removeEventListener("pointercancel", pointerup);
    }
  };
};