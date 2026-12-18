import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { segmentsAfter, splitPhrases } from "./story-phrases";

const TEXT = "Un début, un milieu (entre parenthèses), et une fin.";

describe("story phrase cutting", () => {
  it("never changes the text, whatever the phrases", () => {
    for (const phrases of [[], ["milieu"], ["une fin.", "Un début,"], ["absent"], ["un milieu", "milieu (entre"]]) {
      assert.equal(splitPhrases(TEXT, phrases).map((part) => part.text).join(""), TEXT);
    }
  });

  it("marks each found phrase with its index and ignores missing or overlapping ones", () => {
    assert.deepEqual(splitPhrases("a b c", ["c", "x", "a"]), [
      { text: "a", phrase: 2 },
      { text: " b ", phrase: -1 },
      { text: "c", phrase: 0 },
    ]);
    assert.deepEqual(splitPhrases("abcd", ["abc", "bcd"]), [
      { text: "abc", phrase: 0 },
      { text: "d", phrase: -1 },
    ]);
  });

  it("cuts segments after their markers, each an exact part of the text", () => {
    const segments = segmentsAfter(TEXT, ["début,", "parenthèses),"]);
    assert.deepEqual(segments, ["Un début,", "un milieu (entre parenthèses),", "et une fin."]);
    assert.equal(splitPhrases(TEXT, segments).map((part) => part.text).join(""), TEXT);
  });
});
