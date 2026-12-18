import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { periodYear, timelineEntries } from "./story-timeline";

describe("story timeline", () => {
  it("reads a year only from four digits starting with 19 or 20", () => {
    assert.equal(periodYear("Sept. 2025 — Mai 2026"), 2025);
    assert.equal(periodYear("Janvier 2019"), 2019);
    assert.equal(periodYear("1998"), 1998);
    assert.equal(periodYear("Depuis 12024"), null);
    assert.equal(periodYear("N° 20251"), null);
    assert.equal(periodYear("1850 — 2150"), null);
    assert.equal(periodYear("Aujourd’hui"), null);
  });

  it("keeps six dated entries and sorts them by ascending year", () => {
    const periods = ["2026", "sans date", "2023 - 2024", "2025", "2019", "2025 bis", "2022", "2010", "2001"];
    const kept = timelineEntries(periods.map((period) => ({ period })));
    assert.deepEqual(kept.map((item) => item.row.period), ["2019", "2022", "2023 - 2024", "2025", "2025 bis", "2026"]);
    assert.deepEqual(kept.map((item) => item.year), [2019, 2022, 2023, 2025, 2025, 2026]);
  });
});
