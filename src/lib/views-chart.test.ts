import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { viewsScale } from "./views-chart";

describe("native views histogram scale", () => {
  it("uses integer ticks for zero and single views", () => {
    assert.deepEqual(viewsScale([]), { ceiling: 1, ticks: [0, 1] });
    assert.deepEqual(viewsScale([{ label: "jour", count: 1 }]), { ceiling: 1, ticks: [0, 1] });
  });
  it("includes the largest value without rounding the underlying counts", () => {
    const series = [{ label: "jour", count: 123 }];
    assert.deepEqual(viewsScale(series), { ceiling: 150, ticks: [0, 50, 100, 150] });
    assert.equal(series[0]?.count, 123);
  });
});