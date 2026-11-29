/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { createHashHistory, createRootRouteWithContext, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { playSearchSchema, settingsSearchSchema, tableSearchSchema } from "./schemas.js";
import { PlayView } from "./views/play.js";
import { ResultsView } from "./views/results.js";
import { ScoresView } from "./views/scores.js";
import { SettingsView } from "./views/settings.js";
import { TitleView } from "./views/title.js";
const rootRoute = createRootRouteWithContext()({
  component: Outlet
});
// The title holds the table in attract mode, and a game begun there plays
// on, so it takes the play screen's search (settings panel, table).
const titleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: playSearchSchema,
  component: TitleView
});
const playRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/play",
  validateSearch: playSearchSchema,
  component: PlayView
});
const resultsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/results",
  validateSearch: tableSearchSchema,
  component: ResultsView
});
const scoresRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/scores",
  validateSearch: tableSearchSchema,
  component: ScoresView
});
const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  validateSearch: settingsSearchSchema,
  component: SettingsView
});
const routeTree = rootRoute.addChildren([titleRoute, playRoute, resultsRoute, scoresRoute, settingsRoute]);
export const createAppRouter = context => createRouter({
  routeTree,
  history: createHashHistory(),
  context
});