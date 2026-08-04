import { supabase } from "@/integrations/supabase/client";

export const ARTICLE_IMAGES_BUCKET = "article-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo
export const MAX_SOURCE_VIDEO_BYTES = 500 * 1024 * 1024; // garde-fou avant compression
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 Mo après compression
export const MAX_VIDEO_WIDTH = 1280;
export const VIDEO_BITS_PER_SECOND = 1_500_000;

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif"];
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
export const ACCEPTED_UPLOAD_ACCEPT =
  "image/png,image/jpeg,image/gif,video/mp4,video/quicktime,video/webm,.png,.jpg,.jpeg,.gif,.mp4,.mov,.webm";

/** ~100 ans : l'URL reste stable pour un affichage public. */
const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 100;

/** En dessous, la vidéo encodée est considérée comme quasiment vide. */
const MIN_ENCODED_VIDEO_BYTES = 8 * 1024;

export type ArticleMediaKind = "image" | "video";

export type UploadedArticleMedia = {
  url: string;
  mediaType: ArticleMediaKind;
};

export function detectMediaKind(file: File): ArticleMediaKind | null {
  const name = file.name.toLowerCase();
  if (/\.gif$/.test(name) || file.type === "image/gif") return "video";
  if (/\.(png|jpe?g)$/.test(name) && ACCEPTED_IMAGE_TYPES.includes(file.type)) return "image";
  if (/\.(mp4|mov|webm)$/.test(name) && ACCEPTED_VIDEO_TYPES.includes(file.type)) return "video";
  return null;
}

/** Valide le fichier choisi (image png/jpg/gif ou vidéo mp4/mov/webm). Renvoie un message d'erreur ou null. */
export function validateImageFile(file: File): string | null {
  const kind = detectMediaKind(file);
  if (!kind) {
    return "Format non accepté : uniquement PNG, JPG, GIF, MP4, MOV ou WebM.";
  }
  if (kind === "image" && file.size > MAX_IMAGE_BYTES) {
    return "Image trop lourde : 5 Mo maximum.";
  }
  if (kind === "video" && file.size > MAX_SOURCE_VIDEO_BYTES) {
    return "Vidéo trop lourde : 500 Mo maximum avant compression.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

async function encodeCanvasWebp(canvas: HTMLCanvasElement, quality = 0.85): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
  if (!blob) throw new Error("Conversion WebP impossible.");
  return blob;
}

/** Convertit une image statique en WebP côté navigateur. */
export async function convertToWebp(file: File | Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Conversion WebP impossible.");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  return encodeCanvasWebp(canvas);
}

/* --- WebP animé : muxage manuel des frames encodées par le canvas --- */

function u24(value: number): number[] {
  return [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff];
}

function chunk(fourcc: string, payload: Uint8Array): Uint8Array {
  const size = payload.length;
  const padded = size % 2 === 1 ? size + 1 : size;
  const out = new Uint8Array(8 + padded);
  for (let i = 0; i < 4; i++) out[i] = fourcc.charCodeAt(i);
  new DataView(out.buffer).setUint32(4, size, true);
  out.set(payload, 8);
  return out;
}

/** Extrait le sous-chunk image ("VP8 " / "VP8L") d'un fichier WebP simple. */
function extractImageChunk(buffer: ArrayBuffer): Uint8Array | null {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let offset = 12; // RIFF + taille + WEBP
  while (offset + 8 <= bytes.length) {
    const fourcc = String.fromCharCode(...bytes.slice(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    if (fourcc === "VP8 " || fourcc === "VP8L") {
      return bytes.slice(offset, offset + 8 + (size % 2 === 1 ? size + 1 : size));
    }
    offset += 8 + (size % 2 === 1 ? size + 1 : size);
  }
  return null;
}

function buildAnimatedWebp(
  frames: { data: Uint8Array; durationMs: number }[],
  width: number,
  height: number,
): Blob {
  const vp8x = chunk(
    "VP8X",
    new Uint8Array([0x02, 0, 0, 0, ...u24(width - 1), ...u24(height - 1)]),
  );
  const animPayload = new Uint8Array(6);
  new DataView(animPayload.buffer).setUint32(0, 0x00000000, true); // fond transparent
  new DataView(animPayload.buffer).setUint16(4, 0, true); // boucle infinie
  const anim = chunk("ANIM", animPayload);

  const anmfChunks = frames.map((frame) => {
    const header = new Uint8Array([
      ...u24(0),
      ...u24(0),
      ...u24(width - 1),
      ...u24(height - 1),
      ...u24(Math.max(10, Math.round(frame.durationMs))),
      0x00, // fond, pas de blending alpha spécifique
    ]);
    const payload = new Uint8Array(header.length + frame.data.length);
    payload.set(header, 0);
    payload.set(frame.data, header.length);
    return chunk("ANMF", payload);
  });

  const body = [vp8x, anim, ...anmfChunks];
  const bodyLength = body.reduce((sum, c) => sum + c.length, 0);
  const file = new Uint8Array(12 + bodyLength);
  file.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  new DataView(file.buffer).setUint32(4, 4 + bodyLength, true);
  file.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  let offset = 12;
  for (const c of body) {
    file.set(c, offset);
    offset += c.length;
  }
  return new Blob([file], { type: "image/webp" });
}

/** Convertit un GIF animé en WebP animé ; retombe sur une image fixe si impossible. */
export async function convertGifToAnimatedWebp(file: File): Promise<Blob> {
  const Decoder = (globalThis as unknown as { ImageDecoder?: any }).ImageDecoder;
  if (!Decoder) return convertToWebp(file);

  try {
    const decoder = new Decoder({ data: await file.arrayBuffer(), type: "image/gif" });
    await decoder.completed;
    const track = decoder.tracks.selectedTrack;
    const count: number = track?.frameCount ?? 1;
    if (count <= 1) {
      decoder.close?.();
      return convertToWebp(file);
    }

    const first = await decoder.decode({ frameIndex: 0 });
    const width = first.image.displayWidth;
    const height = first.image.displayHeight;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Conversion impossible.");

    const frames: { data: Uint8Array; durationMs: number }[] = [];
    for (let i = 0; i < count; i++) {
      const { image } = i === 0 ? first : await decoder.decode({ frameIndex: i });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      const blob = await encodeCanvasWebp(canvas, 0.8);
      const data = extractImageChunk(await blob.arrayBuffer());
      if (!data) throw new Error("Frame WebP illisible.");
      frames.push({ data, durationMs: (image.duration ?? 100000) / 1000 });
      image.close?.();
    }
    decoder.close?.();
    return buildAnimatedWebp(frames, width, height);
  } catch {
    return convertToWebp(file);
  }
}

/* ------------------------------------------------------------------ */
/* Vidéos                                                              */
/* ------------------------------------------------------------------ */

function pickVideoMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
  ];
  const supported = (globalThis as unknown as { MediaRecorder?: typeof MediaRecorder })
    .MediaRecorder;
  for (const type of candidates) {
    if (supported?.isTypeSupported?.(type)) return type;
  }
  return "";
}

/** Recompresse la vidéo côté navigateur (1280px max, débit réduit) en WebM si possible, sinon MP4. */
export async function compressVideo(
  file: File,
): Promise<{ blob: Blob; extension: string; contentType: string }> {
  const mimeType = pickVideoMimeType();
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = objectUrl;
  video.muted = true;
  video.playsInline = true;

  try {
    if (!mimeType || typeof (video as any).captureStream !== "function") {
      // Compression impossible : on garde le fichier d'origine.
      const extension = file.name.toLowerCase().endsWith(".webm")
        ? "webm"
        : file.name.toLowerCase().endsWith(".mov")
          ? "mov"
          : "mp4";
      return { blob: file, extension, contentType: file.type || "video/mp4" };
    }

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Vidéo illisible."));
    });

    const scale = Math.min(1, MAX_VIDEO_WIDTH / (video.videoWidth || MAX_VIDEO_WIDTH));
    const width = Math.max(2, Math.round((video.videoWidth || MAX_VIDEO_WIDTH) * scale / 2) * 2);
    const height = Math.max(2, Math.round((video.videoHeight || 720) * scale / 2) * 2);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Compression impossible.");

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) parts.push(e.data);
    };

    const done = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(1000);
    await video.play();

    let raf = 0;
    const draw = () => {
      ctx.drawImage(video, 0, 0, width, height);
      raf = requestAnimationFrame(draw);
    };
    draw();

    await new Promise<void>((resolve) => {
      video.onended = () => resolve();
    });
    cancelAnimationFrame(raf);
    recorder.stop();
    await done;
    stream.getTracks().forEach((t) => t.stop());

    const isWebm = mimeType.startsWith("video/webm");
    return {
      blob: new Blob(parts, { type: mimeType }),
      extension: isWebm ? "webm" : "mp4",
      contentType: isWebm ? "video/webm" : "video/mp4",
    };
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(objectUrl);
  }
}

export function isGif(file: File): boolean {
  return file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");
}

type EncodedMedia =
  | { mediaType: "video"; blob: Blob; extension: string; contentType: string }
  | { mediaType: "image"; blob: Blob };

/** Encode un GIF animé en vidéo (WebM si possible, sinon MP4) côté navigateur. */
export async function encodeGifToVideo(file: File): Promise<EncodedMedia> {
  const Decoder = (globalThis as unknown as { ImageDecoder?: any }).ImageDecoder;
  const mimeType = pickVideoMimeType();

  if (!Decoder || !mimeType) {
    // Repli : WebP animé (ou image fixe) comme avant.
    return { mediaType: "image", blob: await convertGifToAnimatedWebp(file) };
  }

  try {
    const decoder = new Decoder({ data: await file.arrayBuffer(), type: "image/gif" });
    await decoder.completed;
    const track = decoder.tracks.selectedTrack;
    const count: number = track?.frameCount ?? 1;

    const first = await decoder.decode({ frameIndex: 0 });
    const scale = Math.min(1, MAX_VIDEO_WIDTH / (first.image.displayWidth || MAX_VIDEO_WIDTH));
    const width = Math.max(2, Math.round((first.image.displayWidth * scale) / 2) * 2);
    const height = Math.max(2, Math.round((first.image.displayHeight * scale) / 2) * 2);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof canvas.captureStream !== "function") {
      decoder.close?.();
      return { mediaType: "image", blob: await convertGifToAnimatedWebp(file) };
    }

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) parts.push(e.data);
    };
    const done = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(1000);
    // Deux boucles pour obtenir une vidéo lisible même sur un GIF très court.
    for (let loop = 0; loop < 2; loop++) {
      for (let i = 0; i < count; i++) {
        const { image } = loop === 0 && i === 0 ? first : await decoder.decode({ frameIndex: i });
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        const durationMs = Math.min(1000, Math.max(40, (image.duration ?? 100000) / 1000));
        if (!(loop === 0 && i === 0)) image.close?.();
        await new Promise((r) => setTimeout(r, durationMs));
      }
    }
    first.image.close?.();
    recorder.stop();
    await done;
    stream.getTracks().forEach((t) => t.stop());
    decoder.close?.();

    const isWebm = mimeType.startsWith("video/webm");
    const blob = new Blob(parts, { type: mimeType });

    // Une vidéo de quelques Ko à peine = enregistrement quasiment vide : on retombe sur le WebP animé.
    if (blob.size < MIN_ENCODED_VIDEO_BYTES) {
      console.warn(
        `[article-image] encodeGifToVideo : vidéo anormalement petite (${blob.size} octets, seuil ${MIN_ENCODED_VIDEO_BYTES}) — enregistrement probablement vide. Repli sur convertGifToAnimatedWebp.`,
      );
      return { mediaType: "image", blob: await convertGifToAnimatedWebp(file) };
    }

    return {
      mediaType: "video",
      blob,
      extension: isWebm ? "webm" : "mp4",
      contentType: isWebm ? "video/webm" : "video/mp4",
    };
  } catch (err) {
    console.error(
      "[article-image] encodeGifToVideo a échoué (encodage GIF → vidéo) — repli sur convertGifToAnimatedWebp.",
      err,
    );
    return { mediaType: "image", blob: await convertGifToAnimatedWebp(file) };
  }
}



/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

async function uploadBlob(blob: Blob, path: string, contentType: string): Promise<string> {
  const { error } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    .upload(path, blob, { contentType, upsert: false });
  if (error) throw error;

  const { data: signed, error: signErr } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL);
  if (signErr || !signed?.signedUrl) {
    const { data } = supabase.storage.from(ARTICLE_IMAGES_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }
  return signed.signedUrl;
}

/** Convertit/compresse le média puis l'envoie dans le bucket des articles. */
export async function uploadArticleMedia(file: File): Promise<UploadedArticleMedia> {
  const kind = detectMediaKind(file);
  if (!kind) throw new Error("Format non accepté.");

  if (kind === "image") {
    const blob = await convertToWebp(file);
    const url = await uploadBlob(blob, `${crypto.randomUUID()}.webp`, "image/webp");
    return { url, mediaType: "image" };
  }

  const encoded: EncodedMedia = isGif(file)
    ? await encodeGifToVideo(file)
    : { mediaType: "video", ...(await compressVideo(file)) };
  if (encoded.mediaType === "image") {
    const url = await uploadBlob(encoded.blob, `${crypto.randomUUID()}.webp`, "image/webp");
    return { url, mediaType: "image" };
  }
  if (encoded.blob.size > MAX_VIDEO_BYTES) {
    throw new Error(
      `Vidéo trop lourde après compression (${(encoded.blob.size / 1024 / 1024).toFixed(1)} Mo) : 50 Mo maximum.`,
    );
  }
  const url = await uploadBlob(
    encoded.blob,
    `${crypto.randomUUID()}.${encoded.extension}`,
    encoded.contentType,
  );
  return { url, mediaType: "video" };
}


/** Compat : upload d'une image seule. */
export async function uploadArticleImage(file: File): Promise<string> {
  return (await uploadArticleMedia(file)).url;
}
