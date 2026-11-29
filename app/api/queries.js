/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: one query per resource: its key, its source in data/, its
// loader, and the schema that checks the response.
import { queryOptions } from "@tanstack/react-query";
import { parseOrThrow } from "../lib/utils.js";
import { rulesSchema, tablesSchema } from "./schemas.js";
const resource = (file, schema) => queryOptions({
  queryKey: [file],
  queryFn: async () => {
    const response = await fetch(new URL(`../../data/${file}`, import.meta.url).href);
    if (!response.ok) throw new Error(`./data/${file}: HTTP ${response.status}`);
    return parseOrThrow(schema, await response.json(), `./data/${file}`);
  }
});
export const tablesQuery = resource("tables.json", tablesSchema);
export const rulesQuery = resource("rules.json", rulesSchema);