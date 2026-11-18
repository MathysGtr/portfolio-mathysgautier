import { describe, it as test } from "node:test";
import { strict as assert } from "node:assert";
import { imageIndexingDirective } from "./image-indexing";

describe("image indexing restrictions", () => {
  test("images stay excluded from search engines", () => {
    assert.equal(imageIndexingDirective("/assets/portrait.webp", "image/webp"), "noindex, noimageindex");
    assert.equal(imageIndexingDirective("/api/public/media/photo.webp", ""), "noindex, noimageindex");
    assert.equal(imageIndexingDirective("/photo", "image/jpeg"), "noindex, noimageindex");
  });
  test("pages remain searchable without indexing their images", () => {
    assert.equal(imageIndexingDirective("/portfolio", "text/html; charset=utf-8"), "noimageindex");
    assert.equal(imageIndexingDirective("/assets/app.js", "application/javascript"), null);
  });
});