import { jsx as _jsx } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: entry point: initializes Rapier, sets the page title,
// provides query data and the router, reports every error, and renders React.
import RAPIER from "@dimforge/rapier3d-compat";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { ApiProvider } from "./api/client.js";
import { en as strings } from "./locales/en.js";
import { createAppRouter } from "./routes.js";
const reportError = (error, info) => {
  console.error(error, info?.componentStack ?? "");
};
window.addEventListener("error", event => reportError(event.error));
window.addEventListener("unhandledrejection", event => reportError(event.reason));
const mount = document.getElementById("root");
if (mount === null) throw new Error("index.html: #root mount point is missing");
document.title = strings.pageTitle;
await RAPIER.init();
const router = createAppRouter({
  reportError
});
createRoot(mount).render(_jsx(ApiProvider, {
  children: _jsx(RouterProvider, {
    router: router
  })
}));