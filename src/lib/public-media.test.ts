import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { servePublicMedia } from "./public-media.server";

const file = "11111111-1111-4111-8111-111111111111.webp";
const request = new Request(`https://example.com/api/public/media/${file}`);

describe("public media revocation", () => {
  it("checks storage permissions again on the very next request after withdrawal", async () => {
    let published = true;
    let checks = 0;
    const storage: typeof fetch = async (_input, init) => {
      checks++;
      assert.equal(init?.cache, "no-store");
       assert.equal(init?.redirect, "manual");
      return published
        ? new Response("image", { headers: { "content-type": "image/webp", location: "https://example.com/private-token", "cache-control": "public, max-age=31536000" } })
        : new Response("private details", { status: 403 });
    };
    const visible = await servePublicMedia(request, file, "https://storage.example", "sb_publishable_test", storage);
    assert.equal(visible.status, 200);
    assert.equal(await visible.text(), "image");
    assert.equal(visible.headers.get("location"), null);
    assert.match(visible.headers.get("cache-control") ?? "", /no-store/);
    published = false;
    const withdrawn = await servePublicMedia(request, file, "https://storage.example", "sb_publishable_test", storage);
    assert.equal(withdrawn.status, 404);
    assert.equal(await withdrawn.text(), "Not found");
    assert.equal(checks, 2);
  });

  it("preserves partial video reads without accepting visitor credentials", async () => {
    const storage: typeof fetch = async (input, init) => {
      assert.match(String(input), /\/object\/authenticated\/article-images\//);
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("range"), "bytes=0-3");
      assert.equal(headers.get("authorization"), null);
      assert.equal(headers.get("apikey"), "sb_publishable_test");
      return new Response("data", { status: 206, headers: { "content-range": "bytes 0-3/100", "accept-ranges": "bytes", "content-type": "video/mp4" } });
    };
    const response = await servePublicMedia(new Request(request, { headers: { range: "bytes=0-3", authorization: "Bearer visitor" } }), file.replace("webp", "mp4"), "https://storage.example", "sb_publishable_test", storage);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("content-range"), "bytes 0-3/100");
    assert.equal(await response.text(), "data");
  });

  it("rejects paths outside supported media without contacting storage", async () => {
    let calls = 0;
    const storage: typeof fetch = async () => { calls++; return new Response("unexpected"); };
    assert.equal((await servePublicMedia(request, "../secret", "https://storage.example", "test", storage)).status, 404);
    assert.equal(calls, 0);
  });

  it("does not turn redirects or unavailable storage into public access", async () => {
    for (const status of [302, 403, 404, 500]) {
      const response = await servePublicMedia(request, file, "https://storage.example", "test", async () => new Response("details", { status }));
      assert.equal(response.status, 404);
      assert.equal(response.headers.get("location"), null);
    }
  });
});