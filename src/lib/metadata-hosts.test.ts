import assert from "node:assert/strict";
import { test } from "node:test";
import { assertAllowedMetadataUrl, isAllowedMetadataHost } from "./metadata-hosts";

test("the automatic import only reaches the outlets it is meant for", () => {
  assert.equal(isAllowedMetadataHost("www.leparisien.fr"), true);
  assert.equal(isAllowedMetadataHost("leparisien.fr"), true);
  assert.equal(isAllowedMetadataHost("Citoyens.com."), true);
  assert.equal(isAllowedMetadataHost("example.com"), false);
  assert.equal(isAllowedMetadataHost("leparisien.fr.example.com"), false);
  assert.equal(isAllowedMetadataHost("evil-leparisien.fr"), false);
  assert.equal(isAllowedMetadataHost("93.184.216.34"), false);
});

test("a refused address throws before any request", () => {
  assert.doesNotThrow(() => assertAllowedMetadataUrl("https://www.leparisien.fr/a.php"));
  assert.throws(() => assertAllowedMetadataUrl("https://example.com/"));
});
