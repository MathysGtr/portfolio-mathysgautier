/**
 * Encodage vidéo déterministe via WebCodecs (VideoEncoder) + muxage MP4/WebM.
 *
 * L'ancienne approche (canvas.captureStream + MediaRecorder) dépendait du
 * compositeur du navigateur : un canvas hors DOM n'est pas peint, donc le flux
 * capturé restait quasiment vide (quelques Ko). Ici chaque frame est encodée
 * explicitement, sans dépendre du timing réel de lecture.
 */

/** Vidéo : 1280×720 au plus en paysage, 720×1280 en portrait (miniature ~450 px en haute densité). */
export const MAX_VIDEO_WIDTH = 1280;
export const MAX_VIDEO_HEIGHT = 720;
/** Cadence maximale conservée à l'encodage. */
export const MAX_VIDEO_FPS = 30;
/** Bitrate de référence à 1280×720 @30 fps. */
export const VIDEO_BITS_PER_SECOND = 2_764_800;
/** Poids visé pour une vidéo encodée, et plafond absolu accepté à l'envoi. */
export const TARGET_VIDEO_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
/** Images : grand côté maximal, indépendant du plafond vidéo. */
export const MAX_IMAGE_LONG_SIDE = 2000;
/** Part du poids laissée au conteneur (index, en-têtes). */
const CONTAINER_MARGIN = 0.96;

/**
 * Bitrate cible : 0,10 bit par pixel et par image, entre 1,2 et 4,5 Mbps
 * (≈ 2,8 Mbps en 1280×720 à 30 images par seconde). Avec une durée, il est
 * ensuite plafonné pour que le fichier reste sous TARGET_VIDEO_BYTES, donc
 * toujours sous MAX_VIDEO_BYTES.
 */
export function bitrateFor(
  width: number,
  height: number,
  fps = MAX_VIDEO_FPS,
  durationS?: number,
): number {
  const rate = fps > 0 ? Math.min(fps, MAX_VIDEO_FPS) : MAX_VIDEO_FPS;
  const base = Math.min(4_500_000, Math.max(1_200_000, width * height * rate * 0.1));
  if (!durationS || !(durationS > 0)) return Math.round(base);
  const cap = (Math.min(TARGET_VIDEO_BYTES, MAX_VIDEO_BYTES) * 8 * CONTAINER_MARGIN) / durationS;
  return Math.round(Math.min(base, cap));
}

/** Poids au-delà duquel une vidéo doit être ré-encodée. */
export function videoByteBudget(width: number, height: number, fps: number, durationS: number): number {
  return Math.ceil((bitrateFor(width, height, fps, durationS) * durationS) / 8 / CONTAINER_MARGIN);
}

/** Zone de recadrage exprimée en pixels de la source. */
export type CropRect = { x: number; y: number; width: number; height: number };

/** Recadrage validé dans l'éditeur : zone source + résolution de sortie. */
export type CropSpec = {
  rect: CropRect;
  outWidth: number;
  outHeight: number;
};

export type EncodedVideo = {
  blob: Blob;
  extension: string;
  contentType: string;
  width: number | null;
  height: number | null;
};

export function webCodecsAvailable(): boolean {
  const g = globalThis as unknown as { VideoEncoder?: unknown; VideoFrame?: unknown };
  return typeof g.VideoEncoder !== "undefined" && typeof g.VideoFrame !== "undefined";
}

export function imageDecoderAvailable(): boolean {
  return typeof (globalThis as unknown as { ImageDecoder?: unknown }).ImageDecoder !== "undefined";
}

/** Dimension paire, arrondie vers le bas : jamais d'agrandissement. */
function even(n: number): number {
  return Math.max(2, Math.floor(n / 2) * 2);
}

function videoFits(width: number, height: number): boolean {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  return long <= MAX_VIDEO_WIDTH && short <= MAX_VIDEO_HEIGHT;
}

/** Dimensions vidéo de sortie : ≤ 1280×720 (paysage) ou 720×1280 (portrait), paires, sans agrandissement. */
export function resolveOutputSize(
  srcWidth: number,
  srcHeight: number,
  crop?: CropSpec | null,
): { width: number; height: number; rect: CropRect } {
  const fit = (w: number, h: number) => {
    const sw = w || MAX_VIDEO_WIDTH;
    const sh = h || MAX_VIDEO_HEIGHT;
    const portrait = sh > sw;
    const scale = Math.min(
      1,
      (portrait ? MAX_VIDEO_HEIGHT : MAX_VIDEO_WIDTH) / sw,
      (portrait ? MAX_VIDEO_WIDTH : MAX_VIDEO_HEIGHT) / sh,
    );
    return { width: even(sw * scale), height: even(sh * scale) };
  };
  if (crop) {
    const { width, height } = fit(
      Math.min(crop.outWidth, crop.rect.width),
      Math.min(crop.outHeight, crop.rect.height),
    );
    return { width, height, rect: crop.rect };
  }
  const { width, height } = fit(srcWidth, srcHeight);
  return { width, height, rect: { x: 0, y: 0, width: srcWidth, height: srcHeight } };
}

/** Dimensions d'image de sortie : grand côté ≤ 2000 px, ratio conservé, sans agrandissement. */
export function resolveImageSize(
  srcWidth: number,
  srcHeight: number,
  crop?: CropSpec | null,
): { width: number; height: number; rect: CropRect } {
  const w = crop ? Math.min(crop.outWidth, crop.rect.width) : srcWidth;
  const h = crop ? Math.min(crop.outHeight, crop.rect.height) : srcHeight;
  const scale = Math.min(1, MAX_IMAGE_LONG_SIDE / Math.max(w, h, 1));
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    rect: crop ? crop.rect : { x: 0, y: 0, width: srcWidth, height: srcHeight },
  };
}

/* ------------------------------------------------------------------ */
/* Budgets de poids et fichiers déjà conformes                         */
/* ------------------------------------------------------------------ */

/** Poids maximal visé pour une image, selon son grand côté. */
export function imageByteBudget(longSide: number): number {
  if (longSide > 1600) return 450 * 1024;
  if (longSide > 1000) return 250 * 1024;
  return 150 * 1024;
}

export const WEBP_QUALITY_START = 0.9;
export const WEBP_QUALITY_MIN = 0.78;
export const WEBP_QUALITY_STEP = 0.04;
export const ANIMATED_WEBP_QUALITY = 0.85;

/**
 * Encode à la qualité 0,90 puis baisse par pas de 0,04 jusqu'à 0,78 tant que
 * le poids dépasse le budget ; garde le premier résultat conforme (ou, à
 * défaut, celui de la qualité minimale).
 */
export async function encodeWithinBudget<T extends { size: number }>(
  encode: (quality: number) => Promise<T>,
  budget: number,
): Promise<{ result: T; quality: number }> {
  let quality = WEBP_QUALITY_START;
  let result = await encode(quality);
  while (result.size > budget && quality - WEBP_QUALITY_STEP >= WEBP_QUALITY_MIN - 1e-9) {
    quality = Math.round((quality - WEBP_QUALITY_STEP) * 100) / 100;
    result = await encode(quality);
  }
  return { result, quality };
}

/** Seul format d'image servi par le site : un WebP conforme n'est pas ré-encodé. */
export function isCompliantImage(image: {
  type: string;
  width: number;
  height: number;
  bytes: number;
  cropped?: boolean;
}): boolean {
  const longSide = Math.max(image.width, image.height);
  return (
    !image.cropped &&
    image.type === "image/webp" &&
    longSide > 0 &&
    longSide <= MAX_IMAGE_LONG_SIDE &&
    image.bytes <= imageByteBudget(longSide)
  );
}

export type VideoFacts = {
  container: "mp4" | "other";
  codec: string | null;
  width: number;
  height: number;
  fps: number;
  durationS: number;
  hasAudio: boolean;
};

/** MP4/H.264 muet, ≤ 1280×720, ≤ 30 images par seconde et sous le budget : conservé tel quel. */
export function isCompliantVideo(video: VideoFacts & { bytes: number; cropped?: boolean }): boolean {
  return (
    !video.cropped &&
    video.container === "mp4" &&
    video.codec === "avc" &&
    !video.hasAudio &&
    video.width > 0 &&
    video.height > 0 &&
    videoFits(video.width, video.height) &&
    video.fps > 0 &&
    video.fps <= MAX_VIDEO_FPS + 0.5 &&
    video.durationS > 0 &&
    video.bytes <= videoByteBudget(video.width, video.height, video.fps, video.durationS)
  );
}

/** Paliers intermédiaires (×0,5) quand la réduction dépasse un facteur 2. */
export function halvingSteps(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number,
): { width: number; height: number }[] {
  const steps: { width: number; height: number }[] = [];
  let w = srcWidth;
  let h = srcHeight;
  while (w > dstWidth * 2 && h > dstHeight * 2) {
    w = Math.ceil(w / 2);
    h = Math.ceil(h / 2);
    steps.push({ width: w, height: h });
  }
  return steps;
}

function smoothContext(width: number, height: number, alpha: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha });
  if (!ctx) throw new Error("Canvas indisponible.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/** Réduit une zone de la source par paliers, avec un lissage de haute qualité. */
export function drawDownscaled(
  source: CanvasImageSource,
  rect: CropRect,
  width: number,
  height: number,
): HTMLCanvasElement {
  let current: CanvasImageSource = source;
  let from = rect;
  for (const step of halvingSteps(rect.width, rect.height, width, height)) {
    const { canvas, ctx } = smoothContext(step.width, step.height, true);
    ctx.drawImage(current, from.x, from.y, from.width, from.height, 0, 0, step.width, step.height);
    current = canvas;
    from = { x: 0, y: 0, width: step.width, height: step.height };
  }
  const { canvas, ctx } = smoothContext(width, height, true);
  ctx.drawImage(current, from.x, from.y, from.width, from.height, 0, 0, width, height);
  return canvas;
}

const KEY_FRAME_INTERVAL_S = 2;

type FrameSink = {
  add: (source: CanvasImageSource, timestampUs: number, durationUs: number) => Promise<void>;
  finish: () => Promise<EncodedVideo>;
};

/**
 * Prépare un encodeur vidéo pour la taille donnée.
 * Priorité au MP4/H.264 (seul format lu par Safari iOS) ; repli VP9/VP8 en WebM.
 */
async function createWebmSink(
  width: number,
  height: number,
  timing: { fps?: number; durationS?: number } = {},
): Promise<FrameSink> {
  const bitrate = bitrateFor(width, height, timing.fps, timing.durationS);
  const {
    Output,
    BufferTarget,
    Mp4OutputFormat,
    WebMOutputFormat,
    VideoSampleSource,
    VideoSample,
    canEncodeVideo,
  } = await import("mediabunny");

  const supports = async (candidate: "avc" | "vp9" | "vp8") => {
    try {
      return await canEncodeVideo(candidate, { width, height, bitrate });
    } catch {
      return false;
    }
  };

  let codec: "avc" | "vp9" | "vp8" | null = null;
  for (const candidate of ["avc", "vp9", "vp8"] as const) {
    if (await supports(candidate)) {
      codec = candidate;
      break;
    }
  }
  if (!codec) throw new Error("Aucun codec vidéo disponible.");

  const isMp4 = codec === "avc";
  const output = new Output({
    // fastStart : index en tête de fichier, indispensable à la lecture immédiate sur iOS.
    format: isMp4 ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(),
    target: new BufferTarget(),
  });
  const source = new VideoSampleSource({ codec, bitrate, keyFrameInterval: KEY_FRAME_INTERVAL_S });
  output.addVideoTrack(source);
  await output.start();

  let frameCount = 0;
  let lastKeyUs = -Infinity;

  return {
    async add(src, timestampUs, durationUs) {
      const sample = new VideoSample(src, {
        timestamp: timestampUs / 1_000_000,
        duration: Math.max(1, durationUs) / 1_000_000,
      });
      // Image clé toutes les 2 secondes (2 × cadence), quelle que soit la cadence.
      const keyFrame = timestampUs - lastKeyUs >= KEY_FRAME_INTERVAL_S * 1_000_000;
      if (keyFrame) lastKeyUs = timestampUs;
      await source.add(sample, { keyFrame });
      sample.close();
      frameCount += 1;
    },
    async finish() {
      if (frameCount === 0) throw new Error("Aucune frame encodée.");
      await output.finalize();
      const buffer = output.target.buffer;
      if (!buffer) throw new Error("Encodage vidéo vide.");
      return {
        blob: new Blob([buffer], { type: isMp4 ? "video/mp4" : "video/webm" }),
        extension: isMp4 ? "mp4" : "webm",
        contentType: isMp4 ? "video/mp4" : "video/webm",
        width,
        height,
      };
    },
  };
}

function makeCanvas(width: number, height: number) {
  return smoothContext(width, height, false);
}

/* ------------------------------------------------------------------ */
/* GIF → WebM                                                          */
/* ------------------------------------------------------------------ */

/** Encode un GIF animé en WebM, frame par frame, avec recadrage optionnel. */
export async function encodeGifWithWebCodecs(
  file: File,
  crop?: CropSpec | null,
): Promise<EncodedVideo> {
  if (!webCodecsAvailable() || !imageDecoderAvailable()) {
    throw new Error("WebCodecs indisponible.");
  }
  const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" });
  await decoder.tracks.ready;
  await decoder.completed;
  const track = decoder.tracks.selectedTrack;
  const count: number = Math.max(1, track?.frameCount ?? 1);

  const first = await decoder.decode({ frameIndex: 0 });
  const srcW = first.image.displayWidth;
  const srcH = first.image.displayHeight;
  const { width, height, rect } = resolveOutputSize(srcW, srcH, crop);

  const { canvas, ctx } = makeCanvas(width, height);
  const firstDurationUs = Math.max(20_000, first.image.duration ?? 100_000);
  const sink = await createWebmSink(width, height, { fps: 1_000_000 / firstDurationUs });

  let timestampUs = 0;
  try {
    for (let i = 0; i < count; i++) {
      const { image } = i === 0 ? first : await decoder.decode({ frameIndex: i });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
      const durationUs = Math.min(2_000_000, Math.max(20_000, image.duration ?? 100_000));
      await sink.add(canvas, timestampUs, durationUs);
      timestampUs += durationUs;
      image.close?.();
    }
  } finally {
    decoder.close?.();
  }
  return sink.finish();
}

/* ------------------------------------------------------------------ */
/* Vidéo → WebM                                                        */
/* ------------------------------------------------------------------ */

function trackProcessorAvailable(): boolean {
  return (
    typeof (globalThis as unknown as { MediaStreamTrackProcessor?: unknown })
      .MediaStreamTrackProcessor !== "undefined"
  );
}

/** Lit le conteneur sans décoder : format, codec, dimensions affichées, cadence, durée, piste audio. */
export async function inspectVideo(file: Blob): Promise<VideoFacts | null> {
  const { Input, BlobSource, ALL_FORMATS } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return null;
    const [format, codec, width, height, durationS, stats, audio] = await Promise.all([
      input.getFormat(),
      track.getCodec(),
      track.getDisplayWidth(),
      track.getDisplayHeight(),
      input.computeDuration(),
      track.computePacketStats(120),
      input.getAudioTracks(),
    ]);
    return {
      container: format.mimeType.startsWith("video/mp4") ? "mp4" : "other",
      codec,
      width,
      height,
      fps: stats.averagePacketRate,
      durationS,
      hasAudio: audio.length > 0,
    };
  } finally {
    input.dispose();
  }
}

/**
 * Décodage image par image (WebCodecs via mediabunny) : aucune image sautée,
 * contrairement à une lecture en temps réel. La rotation est appliquée.
 */
async function encodeFrameByFrame(file: File, crop?: CropSpec | null): Promise<EncodedVideo> {
  const { Input, BlobSource, ALL_FORMATS, VideoSampleSink } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error("Décodage image par image indisponible.");
    const [srcW, srcH, durationS, stats] = await Promise.all([
      track.getDisplayWidth(),
      track.getDisplayHeight(),
      track.computeDuration(),
      track.computePacketStats(120),
    ]);
    const { width, height, rect } = resolveOutputSize(srcW, srcH, crop);
    const { canvas, ctx } = makeCanvas(width, height);
    const sink = await createWebmSink(width, height, {
      fps: stats.averagePacketRate || MAX_VIDEO_FPS,
      durationS,
    });

    // Cadence bornée à MAX_VIDEO_FPS : les images excédentaires sont ignorées.
    const minStepS = 1 / MAX_VIDEO_FPS;
    let firstS: number | null = null;
    let lastKeptS = -Infinity;
    for await (const sample of new VideoSampleSink(track).samples()) {
      if (firstS === null) firstS = sample.timestamp;
      const tS = sample.timestamp - firstS;
      if (tS - lastKeptS < minStepS - 0.001) {
        sample.close();
        continue;
      }
      lastKeptS = tS;
      sample.draw(ctx, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
      await sink.add(canvas, tS * 1_000_000, Math.max(minStepS, sample.duration) * 1_000_000);
      sample.close();
    }
    return await sink.finish();
  } finally {
    input.dispose();
  }
}

/**
 * Recompresse une vidéo, avec recadrage optionnel : décodage image par image
 * d'abord ; en repli, lecture en temps réel via MediaStreamTrackProcessor, puis
 * balayage temporel du <video> (Safari/Firefox).
 */
export async function encodeVideoWithWebCodecs(
  file: File,
  crop?: CropSpec | null,
): Promise<EncodedVideo> {
  if (!webCodecsAvailable()) {
    throw new Error("WebCodecs indisponible.");
  }
  try {
    return await encodeFrameByFrame(file, crop);
  } catch (err) {
    console.warn("[media-encode] décodage image par image indisponible — repli sur la lecture.", err);
  }
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = objectUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Vidéo illisible."));
    });

    const { width, height, rect } = resolveOutputSize(video.videoWidth, video.videoHeight, crop);
    const { canvas, ctx } = makeCanvas(width, height);
    const knownDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const sink = await createWebmSink(width, height, knownDuration ? { durationS: knownDuration } : {});

    if (trackProcessorAvailable()) {
      const stream = video.captureStream?.();
      const track = stream?.getVideoTracks()[0];
      if (!track) throw new Error("Flux vidéo indisponible.");
      const reader = new MediaStreamTrackProcessor({ track }).readable.getReader();

      const ended = new Promise<void>((resolve) => {
        video.onended = () => resolve();
      });
      await video.play();
      void ended.then(() => track.stop());

      let base: number | null = null;
      let lastKeptUs = -Infinity;
      // Cadence bornée à MAX_VIDEO_FPS : les frames excédentaires sont ignorées.
      const minStepUs = 1_000_000 / MAX_VIDEO_FPS;
      for (;;) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const frame = value;
        if (base === null) base = frame.timestamp;
        const tUs = frame.timestamp - base;
        if (tUs - lastKeptUs < minStepUs - 1_000) {
          frame.close();
          continue;
        }
        lastKeptUs = tUs;
        ctx.drawImage(frame, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
        sink.add(canvas, tUs, Math.max(minStepUs, frame.duration ?? minStepUs));
        frame.close();
      }
      stream?.getTracks().forEach((t) => t.stop());
      return sink.finish();
    }

    // Repli sans MediaStreamTrackProcessor : balayage image par image.
    const fps = 25;
    const stepS = 1 / fps;
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    if (!duration) throw new Error("Durée vidéo inconnue.");

    const seek = (time: number) =>
      new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          video.onseeked = null;
          resolve();
        };
        video.onseeked = done;
        video.currentTime = Math.min(time, Math.max(0, duration - 0.001));
        setTimeout(done, 1500);
      });

    let index = 0;
    for (let t = 0; t < duration; t += stepS) {
      await seek(t);
      ctx.drawImage(video, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
      sink.add(canvas, index * stepS * 1_000_000, stepS * 1_000_000);
      index += 1;
    }
    return sink.finish();
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(objectUrl);
  }
}
