import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { assertActiveEditorialSession } from "./editorial-session.server";

describe("editorial session revocation", () => {
  it("allows an active verified owner session", async () => {
    await assertActiveEditorialSession(async () => ({ data: true, error: null }));
  });
  it("checks again and refuses the same token after sign-out", async () => {
    let active = true;
    let checks = 0;
    const check = async () => { checks++; return { data: active, error: null }; };
    await assertActiveEditorialSession(check);
    active = false;
    await assert.rejects(assertActiveEditorialSession(check), /Accès refusé/);
    assert.equal(checks, 2);
  });
  it("denies missing, expired or unverified sessions", async () => {
    for (const data of [false, null, undefined, "true", 1]) {
      await assert.rejects(assertActiveEditorialSession(async () => ({ data, error: null })), /Accès refusé/);
    }
  });
  it("fails closed without exposing service errors", async () => {
    await assert.rejects(assertActiveEditorialSession(async () => ({ data: true, error: new Error("private details") })), /^Error: Accès refusé$/);
    await assert.rejects(assertActiveEditorialSession(async () => { throw new Error("private details"); }), /^Error: Accès refusé$/);
  });
});