import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { clientIp, rateLimitAllows } from "./rate-limit.server";

describe("public endpoint rate limiting", () => {
  it("refuses counter writes when the distributed limiter fails", () => {
    assert.equal(rateLimitAllows(null, new Error("unavailable"), true), false);
    assert.equal(rateLimitAllows(null, null, true), false);
    assert.equal(rateLimitAllows(true, null, true), true);
    assert.equal(rateLimitAllows(false, null, true), false);
  });
  it("keeps published images available during limiter outages", () => {
    assert.equal(rateLimitAllows(null, new Error("unavailable"), false), true);
    assert.equal(rateLimitAllows(false, null, false), false);
  });
  it("ignores caller-controlled forwarded addresses", () => {
    const request = new Request("https://mathysgautier.com", { headers: { "x-forwarded-for": "1.2.3.4", "x-real-ip": "2.3.4.5" } });
    assert.equal(clientIp(request), "unknown");
    assert.equal(clientIp(new Request(request, { headers: { "cf-connecting-ip": "3.4.5.6", "x-forwarded-for": "1.2.3.4" } })), "3.4.5.6");
  });
});