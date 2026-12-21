import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { anchorProgress, chapterProgress, isFarAway, pinProgress, smoothstep, stackCover } from "./story-progress";

describe("story scroll progress", () => {
  it("draws the thread from 60 % of the screen: 0 at the top of the block, 1 at its bottom", () => {
    assert.equal(anchorProgress(480, 1000, 800), 0);
    assert.equal(anchorProgress(700, 1000, 800), 0);
    assert.equal(anchorProgress(-20, 1000, 800), 0.5);
    assert.equal(anchorProgress(-520, 1000, 800), 1);
    assert.equal(anchorProgress(-900, 1000, 800), 1);
    assert.equal(anchorProgress(-100, 1000, 800, 0.5), 0.5);
  });

  it("measures how much of a stacked card the next one covers", () => {
    assert.equal(stackCover(64, 600, 744, 52), 0);
    assert.equal(stackCover(64, 600, 664, 52), 0);
    assert.equal(stackCover(64, 600, 390, 52), 0.5);
    assert.equal(stackCover(64, 600, 116, 52), 1);
    assert.equal(stackCover(64, 600, 90, 52), 1);
  });

  it("runs chapter progress 0 to 1 across the screen, rounded to 4 decimals", () => {
    assert.deepEqual(chapterProgress(800, 800, 800), { p: 0, pIn: 0, pOut: 0 });
    assert.deepEqual(chapterProgress(0, 800, 800), { p: 0.5, pIn: 1, pOut: 0 });
    assert.deepEqual(chapterProgress(-800, 800, 800), { p: 1, pIn: 1, pOut: 1 });
    assert.equal(chapterProgress(533, 800, 800).pIn, 0.3338);
  });

  it("ignores chapters more than one screen away", () => {
    assert.equal(isFarAway(1700, 800, 800), true);
    assert.equal(isFarAway(-1700, 800, 800), true);
    assert.equal(isFarAway(1500, 800, 800), false);
  });

  it("smooths and clamps pinned phases", () => {
    assert.equal(smoothstep(0.25), 0.15625);
    assert.deepEqual(pinProgress(-800, 2400, 800, [[0, 0.5], [0.5, 1]]), { p: 0.5, k: [1, 0] });
    assert.deepEqual(pinProgress(-400, 2400, 800, [[0, 0.5]]).k, [0.5]);
    assert.deepEqual(pinProgress(-9999, 2400, 800, [[0.5, 1]]), { p: 1, k: [1] });
  });
});
