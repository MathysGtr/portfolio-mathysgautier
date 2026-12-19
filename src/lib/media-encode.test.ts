import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import {
  MAX_VIDEO_BYTES,
  TARGET_VIDEO_BYTES,
  bitrateFor,
  encodeWithinBudget,
  halvingSteps,
  imageByteBudget,
  isCompliantImage,
  isCompliantVideo,
  resolveImageSize,
  resolveOutputSize,
  videoByteBudget,
} from "./media-encode";

describe("video bitrate", () => {
  it("gives 0.10 bit per pixel and per frame, about 2.8 Mbps at 1280×720 and 30 fps", () => {
    assert.equal(bitrateFor(1280, 720, 30), 2_764_800);
  });

  it("stays between 1.2 Mbps and 4.5 Mbps", () => {
    assert.equal(bitrateFor(320, 240, 30), 1_200_000);
    assert.equal(bitrateFor(1280, 720, 12), 1_200_000);
    assert.equal(bitrateFor(4000, 3000, 30), 4_500_000);
    // Above 30 fps the rate counts as 30.
    assert.equal(bitrateFor(1280, 720, 60), bitrateFor(1280, 720, 30));
  });

  it("is capped by duration so the file stays under 8 MB, hence under the upload limit", () => {
    for (const duration of [5, 20, 60, 180, 900]) {
      const bytes = (bitrateFor(1280, 720, 30, duration) * duration) / 8;
      assert.ok(bytes <= TARGET_VIDEO_BYTES, `${duration}s → ${bytes}`);
      assert.ok(bytes < MAX_VIDEO_BYTES);
    }
    // A short clip keeps the full bitrate.
    assert.equal(bitrateFor(1280, 720, 30, 5), 2_764_800);
    assert.ok(bitrateFor(1280, 720, 30, 60) < 1_200_000);
  });
});

describe("output sizes", () => {
  it("fits videos in 1280×720 (landscape) or 720×1280 (portrait), even, never enlarged", () => {
    assert.deepEqual(pick(resolveOutputSize(1920, 1080)), { width: 1280, height: 720 });
    assert.deepEqual(pick(resolveOutputSize(1080, 1920)), { width: 720, height: 1280 });
    assert.deepEqual(pick(resolveOutputSize(481, 319)), { width: 480, height: 318 });
    assert.deepEqual(pick(resolveOutputSize(640, 360)), { width: 640, height: 360 });
  });

  it("caps images at 2000 px on the long side only, so a portrait photo keeps its size", () => {
    assert.deepEqual(pick(resolveImageSize(1500, 2000)), { width: 1500, height: 2000 });
    assert.deepEqual(pick(resolveImageSize(6000, 4000)), { width: 2000, height: 1333 });
    assert.deepEqual(pick(resolveImageSize(800, 600)), { width: 800, height: 600 });
  });

  it("halves in steps only while the reduction exceeds a factor of 2", () => {
    assert.deepEqual(halvingSteps(1000, 800, 600, 480), []);
    assert.deepEqual(halvingSteps(4000, 3000, 900, 675), [
      { width: 2000, height: 1500 },
      { width: 1000, height: 750 },
    ]);
  });
});

describe("adaptive WebP", () => {
  // Stand-in encoder: the size grows with quality, like a real one.
  const encoder = (bytesAtFull: number) => {
    const tried: number[] = [];
    return {
      tried,
      encode: async (quality: number) => {
        tried.push(quality);
        return { size: Math.round(bytesAtFull * quality ** 6) };
      },
    };
  };

  it("uses the budget of the long side", () => {
    assert.equal(imageByteBudget(2000), 450 * 1024);
    assert.equal(imageByteBudget(1600), 250 * 1024);
    assert.equal(imageByteBudget(1000), 150 * 1024);
  });

  it("keeps 0.90 when the first result fits", async () => {
    const { tried, encode } = encoder(200_000);
    const { result, quality } = await encodeWithinBudget(encode, imageByteBudget(1200));
    assert.equal(quality, 0.9);
    assert.deepEqual(tried, [0.9]);
    assert.ok(result.size <= imageByteBudget(1200));
  });

  it("lowers quality by 0.04 and keeps the first result within the budget", async () => {
    const budget = imageByteBudget(900);
    const { tried, encode } = encoder(380_000);
    const { result, quality } = await encodeWithinBudget(encode, budget);
    assert.deepEqual(tried, [0.9, 0.86, 0.82]);
    assert.equal(quality, 0.82);
    assert.ok(result.size <= budget);
  });

  it("never goes below 0.78, even when the budget cannot be met", async () => {
    const { tried, encode } = encoder(5_000_000);
    const { quality } = await encodeWithinBudget(encode, imageByteBudget(900));
    assert.deepEqual(tried, [0.9, 0.86, 0.82, 0.78]);
    assert.equal(quality, 0.78);
  });
});

describe("files already compliant are kept without re-encoding", () => {
  const webp = { type: "image/webp", width: 1200, height: 800, bytes: 180 * 1024 };
  const mp4 = {
    container: "mp4" as const,
    codec: "avc",
    width: 1280,
    height: 720,
    fps: 30,
    durationS: 10,
    hasAudio: false,
    bytes: 3_000_000,
  };

  it("keeps a WebP within size and weight limits", () => {
    assert.equal(isCompliantImage(webp), true);
    assert.equal(isCompliantImage({ ...webp, width: 1080, height: 1920 }), true);
  });

  it("re-encodes an image that is cropped, too large, too heavy or in another format", () => {
    assert.equal(isCompliantImage({ ...webp, cropped: true }), false);
    assert.equal(isCompliantImage({ ...webp, width: 2400 }), false);
    assert.equal(isCompliantImage({ ...webp, bytes: 300 * 1024 }), false);
    assert.equal(isCompliantImage({ ...webp, type: "image/png" }), false);
  });

  it("keeps a silent H.264 MP4 within 1280×720, 30 fps and its weight budget", () => {
    assert.equal(isCompliantVideo(mp4), true);
    assert.equal(isCompliantVideo({ ...mp4, width: 720, height: 1280 }), true);
    assert.ok(mp4.bytes <= videoByteBudget(1280, 720, 30, 10));
  });

  it("re-encodes a video that breaks any of the rules", () => {
    assert.equal(isCompliantVideo({ ...mp4, cropped: true }), false);
    assert.equal(isCompliantVideo({ ...mp4, container: "other" }), false);
    assert.equal(isCompliantVideo({ ...mp4, codec: "vp9" }), false);
    assert.equal(isCompliantVideo({ ...mp4, hasAudio: true }), false);
    assert.equal(isCompliantVideo({ ...mp4, width: 1920, height: 1080 }), false);
    assert.equal(isCompliantVideo({ ...mp4, fps: 60 }), false);
    assert.equal(isCompliantVideo({ ...mp4, bytes: 6_000_000 }), false);
    assert.equal(isCompliantVideo({ ...mp4, durationS: 600, bytes: 9 * 1024 * 1024 }), false);
  });
});

function pick(size: { width: number; height: number }) {
  return { width: size.width, height: size.height };
}
