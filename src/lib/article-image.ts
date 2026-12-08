import { supabase } from "@/integrations/supabase/client";
import { EditorialMediaPreviews } from "@/lib/editorial-media-preview";
import {
  encodeGifWithWebCodecs,
  encodeVideoWithWebCodecs,
  resolveOutputSize,
  MAX_VIDEO_WIDTH,
  VIDEO_BITS_PER_SECOND,
  bitrateFor,
  type CropSpec,
} from "@/lib/media-encode";

export type { CropSpec } from "@/lib/media-encode";
export { MAX_VIDEO_WIDTH, VIDEO_BITS_PER_SECOND };

export const ARTICLE_IMAGES_BUCKET = "article-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo
export const MAX_SOURCE_VIDEO_BYTES = 500 * 1024 * 1024; // garde-fou avant compression
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 Mo après compression

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif"];
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
export const ACCEPTED_UPLOAD_ACCEPT =
  "image/png,image/jpeg,image/gif,video/mp4,video/quicktime,video/webm,.png,.jpg,.jpeg,.gif,.mp4,.mov,.webm";

/** Préfixe stocké en base : le serveur ne sert le fichier que pour un contenu publié. */
export const MEDIA_PROXY_PREFIX = "/api/public/media/";
const editorialPreviews = new EditorialMediaPreviews();
let previewAuthSubscriptionStarted = false;

export function releaseMediaUrl(url: string): void {
  editorialPreviews.release(url);
}

/**
 * Convertit une référence stockée en URL lisible par la rédaction (y compris
 * pour un contenu non publié), via un téléchargement authentifié et une URL locale.
 */
export async function resolveMediaUrl(url: string): Promise<string> {
  if (!url.startsWith(MEDIA_PROXY_PREFIX)) return url;
  const file = url.slice(MEDIA_PROXY_PREFIX.length);
  if (!/^[0-9a-f-]{36}\.(webp|mp4|webm|mov)$/i.test(file)) throw new Error("Média inaccessible.");
  if (!previewAuthSubscriptionStarted) {
    previewAuthSubscriptionStarted = true;
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) editorialPreviews.clear();
    });
  }
  return editorialPreviews.resolve(() => loadMediaBlob(url));
}

/** Read existing media for cropping without fetching a blob URL through CSP. */
export async function loadMediaBlob(url: string): Promise<Blob> {
  if (!url.startsWith(MEDIA_PROXY_PREFIX)) {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Média inaccessible.");
    return response.blob();
  }
  const file = url.slice(MEDIA_PROXY_PREFIX.length);
  if (!/^[0-9a-f-]{36}\.(webp|mp4|webm|mov)$/i.test(file)) throw new Error("Média inaccessible.");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Session terminée.");
    // A session token is sent as a header, never embedded in the rendered URL.
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/authenticated/${ARTICLE_IMAGES_BUCKET}/${file}`,
      {
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
        redirect: "error",
      },
    );
    if (!response.ok) throw new Error("Média inaccessible.");
    return response.blob();
}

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

/** Convertit une image statique en WebP côté navigateur, avec recadrage optionnel. */
export async function convertToWebp(file: File | Blob, crop?: CropSpec | null): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { width, height, rect } = resolveOutputSize(bitmap.width, bitmap.height, crop);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Conversion WebP impossible.");
  ctx.drawImage(bitmap, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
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
export async function convertGifToAnimatedWebp(file: File, crop?: CropSpec | null): Promise<Blob> {
  if (typeof ImageDecoder === "undefined") return convertToWebp(file, crop);

  try {
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" });
    await decoder.tracks.ready;
    await decoder.completed;
    const track = decoder.tracks.selectedTrack;
    const count: number = track?.frameCount ?? 1;
    if (count <= 1) {
      decoder.close?.();
      return convertToWebp(file, crop);
    }

    const first = await decoder.decode({ frameIndex: 0 });
    const size = resolveOutputSize(first.image.displayWidth, first.image.displayHeight, crop);
    const { width, height, rect } = size;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Conversion impossible.");

    const frames: { data: Uint8Array; durationMs: number }[] = [];
    for (let i = 0; i < count; i++) {
      const { image } = i === 0 ? first : await decoder.decode({ frameIndex: i });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
      const blob = await encodeCanvasWebp(canvas, 0.8);
      const data = extractImageChunk(await blob.arrayBuffer());
      if (!data) throw new Error("Frame WebP illisible.");
      frames.push({ data, durationMs: (image.duration ?? 100000) / 1000 });
      image.close?.();
    }
    decoder.close?.();
    return buildAnimatedWebp(frames, width, height);
  } catch {
    return convertToWebp(file, crop);
  }
}

/* ------------------------------------------------------------------ */
/* Vidéos                                                              */
/* ------------------------------------------------------------------ */

function pickVideoMimeType(): string {
  // MP4/H.264 d'abord : c'est le seul conteneur lu par Safari iOS.
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const supported = (globalThis as unknown as { MediaRecorder?: typeof MediaRecorder })
    .MediaRecorder;
  for (const type of candidates) {
    if (supported?.isTypeSupported?.(type)) return type;
  }
  return "";
}

/**
 * Recompresse la vidéo côté navigateur, avec recadrage optionnel.
 * Encodage déterministe via WebCodecs ; repli MediaRecorder si indisponible.
 */
export async function compressVideo(
  file: File,
  crop?: CropSpec | null,
): Promise<{ blob: Blob; extension: string; contentType: string }> {
  try {
    return await encodeVideoWithWebCodecs(file, crop);
  } catch (err) {
    console.warn(
      "[article-image] compressVideo : encodage WebCodecs indisponible — repli MediaRecorder.",
      err,
    );
  }

  const mimeType = pickVideoMimeType();
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = objectUrl;
  video.muted = true;
  video.playsInline = true;

  try {
    if (!mimeType || typeof video.captureStream !== "function") {
      // Recompression impossible : on ne peut pas rendre un fichier non recadré.
      if (crop) {
        throw new Error(
          "Recadrage vidéo impossible sur ce navigateur : essayez depuis Chrome ou Edge.",
        );
      }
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

    const { width, height, rect } = resolveOutputSize(video.videoWidth, video.videoHeight, crop);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Compression impossible.");

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: bitrateFor(width, height),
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
      ctx.drawImage(video, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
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

/**
 * Encode un GIF animé en vidéo WebM via WebCodecs (déterministe, frame par frame).
 * Repli sur le WebP animé si WebCodecs est indisponible.
 */
export async function encodeGifToVideo(file: File, crop?: CropSpec | null): Promise<EncodedMedia> {
  try {
    const encoded = await encodeGifWithWebCodecs(file, crop);
    if (encoded.blob.size < MIN_ENCODED_VIDEO_BYTES) {
      console.warn(
        `[article-image] encodeGifToVideo : vidéo anormalement petite (${encoded.blob.size} octets, seuil ${MIN_ENCODED_VIDEO_BYTES}) — repli sur convertGifToAnimatedWebp.`,
      );
      return { mediaType: "image", blob: await convertGifToAnimatedWebp(file, crop) };
    }
    return { mediaType: "video", ...encoded };
  } catch (err) {
    console.error(
      "[article-image] encodeGifToVideo a échoué (encodage GIF → vidéo WebCodecs) — repli sur convertGifToAnimatedWebp.",
      err,
    );
    return { mediaType: "image", blob: await convertGifToAnimatedWebp(file, crop) };
  }
}

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

async function uploadBlob(blob: Blob, path: string, contentType: string): Promise<string> {
  const { error } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    // Les chemins sont uniques (jamais réécrits) : cache navigateur/CDN d'un an.
    .upload(path, blob, { contentType, upsert: false, cacheControl: "31536000" });
  if (error) throw error;
  return `${MEDIA_PROXY_PREFIX}${path}`;
}

/** Convertit/compresse le média (recadrage optionnel) puis l'envoie dans le bucket des articles. */
export async function uploadArticleMedia(
  file: File,
  crop?: CropSpec | null,
): Promise<UploadedArticleMedia> {
  const kind = detectMediaKind(file);
  if (!kind) throw new Error("Format non accepté.");

  if (kind === "image") {
    const blob = await convertToWebp(file);
    const url = await uploadBlob(blob, `${crypto.randomUUID()}.webp`, "image/webp");
    return { url, mediaType: "image" };
  }

  const encoded: EncodedMedia = isGif(file)
    ? await encodeGifToVideo(file, crop)
    : { mediaType: "video", ...(await compressVideo(file, crop)) };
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
