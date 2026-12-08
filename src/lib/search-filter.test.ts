import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { searchGroups } from "./search-filter";
import type { SearchEntry } from "../data/search-index";

const entries: SearchEntry[] = [
  { id: "cv", category: "Pages", title: "Parcours", keywords: "expériences formation", to: "/parcours" },
  { id: "a", category: "Articles", title: "Élections européennes", to: "/portfolio", hash: "article-a" },
  { id: "b", category: "Articles", title: "Données publiques", subtitle: "Élections", to: "/portfolio" },
];

describe("native command search", () => {
  it("matches accents, keywords and subtitles while prioritizing titles", () => {
    assert.equal(searchGroups(entries, "experiences")[0]?.[1][0]?.id, "cv");
    assert.deepEqual(searchGroups(entries, "elections")[0]?.[1].map((e) => e.id), ["a", "b"]);
    assert.equal(searchGroups(entries, "elections")[0]?.[1][0]?.hash, "article-a");
  });
  it("retains fuzzy abbreviated matching and returns no unrelated results", () => {
    assert.equal(searchGroups(entries, "prcrs")[0]?.[1][0]?.id, "cv");
    assert.deepEqual(searchGroups(entries, "zzzzzz"), []);
  });
  it("keeps six entries per category and shows initial results for short queries", () => {
    const many: SearchEntry[] = Array.from({ length: 40 }, (_, i) => ({
      id: String(i), category: "Articles", title: `Article ${i}`, to: "/portfolio",
    }));
    assert.equal(searchGroups(many, "article")[0]?.[1].length, 6);
    assert.deepEqual(searchGroups(entries, "p"), searchGroups(entries, ""));
  });
});