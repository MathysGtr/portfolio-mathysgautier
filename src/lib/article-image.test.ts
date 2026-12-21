import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import {
  ACCEPTED_UPLOAD_ACCEPT,
  IMAGE_DECODE_ERROR_MESSAGE,
  MAX_SOURCE_IMAGE_BYTES,
  detectMediaKind,
  encodeStillImage,
  validateImageFile,
} from "./article-image";

function sourceFile(name: string, type: string, size = 1): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("source image validation", () => {
  it("accepts original photos up to 40 MB before compression", () => {
    assert.equal(MAX_SOURCE_IMAGE_BYTES, 40 * 1024 * 1024);
    assert.equal(validateImageFile(sourceFile("photo.jpg", "image/jpeg", 12 * 1024 * 1024)), null);
    assert.equal(validateImageFile(sourceFile("photo.png", "image/png", MAX_SOURCE_IMAGE_BYTES)), null);
  });

  it("rejects only source images above 40 MB with the pre-compression message", () => {
    assert.equal(
      validateImageFile(sourceFile("photo.jpg", "image/jpeg", MAX_SOURCE_IMAGE_BYTES + 1)),
      "Image trop lourde : 40 Mo maximum avant compression.",
    );
  });

  it("accepts WebP as an input format and in the file picker", () => {
    const webp = sourceFile("photo.webp", "image/webp");
    assert.equal(detectMediaKind(webp), "image");
    assert.equal(validateImageFile(webp), null);
    assert.ok(ACCEPTED_UPLOAD_ACCEPT.split(",").includes("image/webp"));
    assert.ok(ACCEPTED_UPLOAD_ACCEPT.split(",").includes(".webp"));
  });

  it("explains how to export a photo when the browser cannot decode it", async () => {
    const originalCreateImageBitmap = globalThis.createImageBitmap;
    globalThis.createImageBitmap = async () => {
      throw new Error("Unsupported image data");
    };
    try {
      await assert.rejects(encodeStillImage(sourceFile("photo.jpg", "image/jpeg")), {
        message: IMAGE_DECODE_ERROR_MESSAGE,
      });
      assert.equal(
        IMAGE_DECODE_ERROR_MESSAGE,
        "Format non lisible par ce navigateur : exportez la photo en JPG.",
      );
    } finally {
      globalThis.createImageBitmap = originalCreateImageBitmap;
    }
  });
});
