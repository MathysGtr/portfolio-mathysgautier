import { defaultFilter } from "cmdk";
import type { SearchCategory, SearchEntry } from "@/data/search-index";

const CATEGORY_ORDER: readonly SearchCategory[] = ["Pages", "Articles", "Podcasts", "Dataviz", "Projets"];

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Reuse cmdk's fuzzy engine, retaining field priority and bounded category groups. */
export function searchGroups(entries: readonly SearchEntry[], query: string) {
  const q = normalize(query.trim());
  const list = q.length < 2
    ? entries
    : entries.map((item) => ({
        item,
        score: Math.max(
          defaultFilter(normalize(item.title), q) * 0.6,
          defaultFilter(normalize(item.subtitle ?? ""), q) * 0.25,
          defaultFilter(normalize(item.keywords ?? ""), q) * 0.15,
        ),
      }))
      .filter(({ score }) => score >= 0.001)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)
      .map(({ item }) => item);
  const grouped = new Map<SearchCategory, SearchEntry[]>();
  for (const item of list) {
    const bucket = grouped.get(item.category) ?? [];
    if (bucket.length >= 6) continue;
    bucket.push(item);
    grouped.set(item.category, bucket);
  }
  return CATEGORY_ORDER.flatMap((category) => {
    const items = grouped.get(category);
    return items ? [[category, items] as const] : [];
  });
}