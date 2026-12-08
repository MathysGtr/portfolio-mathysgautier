import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { EditorialMediaPreviews } from "./editorial-media-preview";

describe("editorial preview revocation", () => {
  it("revokes all private image and video previews on sign-out", async () => {
    const revoked: string[] = [];
    let count = 0;
    const previews = new EditorialMediaPreviews(() => `blob:preview-${++count}`, (url) => revoked.push(url));
    const image = await previews.resolve(async () => new Blob(["image"], { type: "image/webp" }));
    const video = await previews.resolve(async () => new Blob(["video"], { type: "video/mp4" }));
    previews.clear();
    assert.deepEqual(revoked, [image, video]);
    previews.clear();
    assert.equal(revoked.length, 2);
  });

  it("cannot create a preview when its download finishes after sign-out", async () => {
    let finish: ((blob: Blob) => void) | undefined;
    let created = 0;
    const previews = new EditorialMediaPreviews(() => { created++; return "blob:unexpected"; });
    const pending = previews.resolve(() => new Promise<Blob>((resolve) => { finish = resolve; }));
    previews.clear();
    if (!finish) throw new Error("Download did not start");
    finish(new Blob(["draft"]));
    await assert.rejects(pending, /Session terminée/);
    assert.equal(created, 0);
  });

  it("releases unused previews without affecting another preview", async () => {
    const revoked: string[] = [];
    let count = 0;
    const previews = new EditorialMediaPreviews(() => `blob:preview-${++count}`, (url) => revoked.push(url));
    const first = await previews.resolve(async () => new Blob(["one"]));
    const second = await previews.resolve(async () => new Blob(["two"]));
    previews.release(first);
    previews.release(first);
    assert.deepEqual(revoked, [first]);
    previews.clear();
    assert.deepEqual(revoked, [first, second]);
  });
});