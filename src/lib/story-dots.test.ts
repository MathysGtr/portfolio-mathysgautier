import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { barHeights, dotLayout, mulberry32 } from "./story-dots";

describe("story dots", () => {
  it("is deterministic: same seed, same dots", () => {
    assert.deepEqual(dotLayout(64), dotLayout(64));
    assert.deepEqual(dotLayout(40), dotLayout(40));
    assert.notDeepEqual(dotLayout(64, 1), dotLayout(64, 2));
    const random = mulberry32(42);
    const again = mulberry32(42);
    assert.equal(random(), again());
  });

  it("gives every dot three finite positions, without two dots on the same grid or bar slot", () => {
    for (const count of [64, 40]) {
      const dots = dotLayout(count);
      assert.equal(dots.length, count);
      assert.ok(dots.every((dot) => Object.values(dot).every(Number.isFinite)));
      assert.equal(new Set(dots.map((dot) => `${dot.gx}:${dot.gy}`)).size, count);
      assert.equal(new Set(dots.map((dot) => `${dot.bx}:${dot.by}`)).size, count);
      assert.equal(new Set(dots.map((dot) => dot.bx)).size, 8);
    }
  });

  it("keeps eight bars that add up to the number of dots", () => {
    for (const count of [64, 40]) {
      const heights = barHeights(count, mulberry32(7));
      assert.equal(heights.length, 8);
      assert.equal(heights.reduce((sum, height) => sum + height, 0), count);
      assert.ok(heights.every((height) => height >= 1));
    }
  });
});
