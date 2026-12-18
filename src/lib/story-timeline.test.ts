import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { careerCurve, periodYear, timelineEntries } from "./story-timeline";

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

  it("draws a rising curve with one point per entry and growing thresholds", () => {
    const { d, points } = careerCurve([2019, 2022, 2023, 2025, 2025, 2026], 100, 140);
    assert.equal(points.length, 6);
    assert.ok(d.startsWith("M") && d.split("C").length === 6);
    assert.ok(!/[a-zA-Z]{2}|NaN/.test(d));
    for (let index = 1; index < points.length; index += 1) {
      assert.ok(points[index]!.x > points[index - 1]!.x, "moves right");
      assert.ok(points[index]!.y < points[index - 1]!.y, "moves up");
      assert.ok(points[index]!.t > points[index - 1]!.t, "threshold grows");
    }
    assert.equal(points[0]!.t, 0);
    assert.equal(points[5]!.t, 1);
    assert.deepEqual(careerCurve([], 100, 140), { d: "", points: [] });
  });
});
