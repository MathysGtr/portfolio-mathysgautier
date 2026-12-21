import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { careerBlocks, railPath } from "./story-career";

const categories = [
  { slug: "competences", label: "Compétences", display_order: 1 },
  { slug: "formations", label: "Formations", display_order: 2 },
  { slug: "engagements", label: "Engagements", display_order: 5 },
  { slug: "journalisme", label: "Journalisme", display_order: 3 },
  { slug: "autres", label: "Autres", display_order: 4 },
  { slug: "langues", label: "Langues", display_order: 6 },
];
const row = (category: string, display_order: number, id: string) => ({ category, display_order, id });

describe("story CV blocks", () => {
  it("tells experiences first, in the order of /parcours, then formations", () => {
    const blocks = careerBlocks(categories, [
      row("formations", 1, "f1"),
      row("engagements", 0, "e0"),
      row("journalisme", 2, "j2"),
      row("journalisme", 1, "j1"),
      row("autres", 1, "a1"),
    ]);
    assert.deepEqual(blocks.experiences.map((group) => group.slug), ["journalisme", "autres", "engagements"]);
    assert.deepEqual(blocks.experiences.map((group) => group.label), ["Journalisme", "Autres", "Engagements"]);
    assert.deepEqual(blocks.experiences[0]?.rows.map((item) => item.id), ["j1", "j2"]);
    assert.equal(blocks.formations?.label, "Formations");
    assert.deepEqual(blocks.formations?.rows.map((item) => item.id), ["f1"]);
  });

  it("leaves out competences, langues and empty categories", () => {
    const blocks = careerBlocks(categories, [row("competences", 1, "c"), row("langues", 1, "l"), row("autres", 1, "a")]);
    assert.deepEqual(blocks.experiences.map((group) => group.slug), ["autres"]);
    assert.equal(blocks.formations, null);
  });

  it("draws one thread from the top to the bottom of its box", () => {
    const d = railPath(6);
    assert.ok(d.startsWith("M8 0 C"));
    assert.ok(d.endsWith(" 8 1000"));
    assert.equal(d.split("C").length - 1, 6);
  });
});
