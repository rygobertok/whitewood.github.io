/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
export const createRegistry = () => {
  const parts = new Map();
  return {
    add: (handle, part) => {
      parts.set(handle, part);
    },
    get: handle => parts.get(handle)
  };
};