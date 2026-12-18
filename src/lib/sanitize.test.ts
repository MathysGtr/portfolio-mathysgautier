import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { parseRichText, safeHref } from "./sanitize";

const tags = (html: string) => JSON.stringify(parseRichText(html));

describe("rich text", () => {
  it("keeps the allowed formatting as elements", () => {
    assert.deepEqual(parseRichText('<p>Un <strong>mot</strong> &amp; un <a href="https://exemple.fr">lien</a><br></p>'), [
      {
        tag: "p",
        children: [
          "Un ",
          { tag: "strong", children: ["mot"] },
          " & un ",
          { tag: "a", href: "https://exemple.fr", children: ["lien"] },
          { tag: "br", children: [] },
        ],
      },
    ]);
  });
  it("leaves an unterminated tag as plain text", () => {
    assert.deepEqual(parseRichText("Bonjour <img src=x onerror=alert(1)"), ["Bonjour <img src=x onerror=alert(1)"]);
    assert.deepEqual(parseRichText("<p>a</p><script src=//evil/x.js "), [
      { tag: "p", children: ["a"] },
      "<script src=//evil/x.js ",
    ]);
  });
  it("never produces an element outside the allowed list", () => {
    const out = tags('<img src=x onerror=alert(1)><script>alert(1)</script><scri<script>pt>x</script><p onclick="x()">ok</p>');
    assert.equal(/"tag":"(?!p")/.test(out), false);
    assert.equal(out.includes("onclick"), false);
    assert.equal(out.includes("alert(1)</script>"), false);
  });
  it("only keeps safe link targets", () => {
    assert.equal(safeHref("https://exemple.fr/a?b=1&amp;c=2"), "https://exemple.fr/a?b=1&c=2");
    assert.equal(safeHref("mailto:a@b.fr"), "mailto:a@b.fr");
    assert.equal(safeHref("/parcours"), "/parcours");
    for (const bad of ["javascript:alert(1)", "java&#9;script:alert(1)", "&#106;avascript:alert(1)", " data:text/html,x", "//evil.fr", "vbscript:x"]) {
      assert.equal(safeHref(bad), undefined, bad);
    }
    assert.deepEqual(parseRichText('<a href="javascript:alert(1)">x</a>'), [{ tag: "a", children: ["x"] }]);
  });
  it("bounds nesting depth", () => {
    const deep = JSON.stringify(parseRichText("<em>".repeat(5000) + "x"));
    assert.equal(deep.split('"tag"').length - 1, 8);
  });
});
