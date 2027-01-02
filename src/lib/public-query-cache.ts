import type { QueryKey } from "@tanstack/react-query";

const PUBLIC_QUERY_KEYS = new Set([
  "portfolio", "projets", "projets-count", "parcours", "dataviz-projects",
  "home-highlights", "home-editorial-favorites", "recit-chapters",
]);

export function isPublicQueryKey(queryKey: QueryKey): boolean {
  return queryKey.length === 1 && typeof queryKey[0] === "string" && PUBLIC_QUERY_KEYS.has(queryKey[0]);
}