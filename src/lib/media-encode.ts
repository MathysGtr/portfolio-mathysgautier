/**
 * Encodage vidéo déterministe via WebCodecs (VideoEncoder) + muxage WebM.
 *
 * L'ancienne approche (canvas.captureStream + MediaRecorder) dépendait du
 * compositeur du navigateur : un canvas hors DOM n'est pas peint, donc le flux
 * capturé restait quasiment vide (quelques Ko). Ici chaque frame est encodée
 * explicitement, sans dépendre du timing réel de lecture.
 */

/** Résolution maximale de sortie : 720p suffit pour du web (LCP, bande passante). */
export const MAX_VIDEO_WIDTH = 1280;
export const MAX_VIDEO_HEIGHT = 720;
/** Cadence maximale conservée à l'encodage. */
export const MAX_VIDEO_FPS = 30;
/** Bitrate de référence à 1280×720 @30 fps (~900 kbps). */
export const VIDEO_BITS_PER_SECOND = 900_000;

/**
 * Bitrate cible proportionnel au nombre de pixels : ~0,1 bit par pixel et par
 * seconde, borné entre 350 kbps et 1,5 Mbps. Un plan fixe 480p tombe donc
 * naturellement autour de 400 kbps, un 720p animé autour de 1 Mbps.
 */
export function bitrateFor(width: number, height: number, fps = MAX_VIDEO_FPS): number {
  const bits = width * height * Math.min(fps, MAX_VIDEO_FPS) * 0.04;
  return Math.round(Math.min(1_500_000, Math.max(350_000, bits)));
}

/** Zone de recadrage exprimée en pixels de la source. */
export type CropRect = { x: number; y: number; width: number; height: number };

/** Recadrage validé dans l'éditeur : zone source + résolution de sortie. */
export type CropSpec = {
  rect: CropRect;
  outWidth: number;
  outHeight: number;
};

export type EncodedVideo = { blob: Blob; extension: string; contentType: string };

const VP9_CODEC = "vp09.00.10.08";
const VP8_CODEC = "vp8";

export function webCodecsAvailable(): boolean {
  const g = globalThis as unknown as { VideoEncoder?: unknown; VideoFrame?: unknown };
  return typeof g.VideoEncoder !== "undefined" && typeof g.VideoFrame !== "undefined";
}

export function imageDecoderAvailable(): boolean {
  return typeof (globalThis as unknown as { ImageDecoder?: unknown }).ImageDecoder !== "undefined";
}

function even(n: number): number {
  return Math.max(2, Math.round(n / 2) * 2);
}

/** Dimensions de sortie : ≤ 1280×720, recadrage respecté. Jamais d'agrandissement. */
export function resolveOutputSize(
  srcWidth: number,
  srcHeight: number,
  crop?: CropSpec | null,
): { width: number; height: number; rect: CropRect } {
  const fit = (w: number, h: number) => {
    const scale = Math.min(
      1,
      MAX_VIDEO_WIDTH / (w || MAX_VIDEO_WIDTH),
      MAX_VIDEO_HEIGHT / (h || MAX_VIDEO_HEIGHT),
    );
    return {
      width: even((w || MAX_VIDEO_WIDTH) * scale),
      height: even((h || MAX_VIDEO_HEIGHT) * scale),
    };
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

type FrameSink = {
  add: (source: CanvasImageSource, timestampUs: number, durationUs: number) => Promise<void>;
  finish: () => Promise<EncodedVideo>;
};

/**
 * Prépare un encodeur vidéo pour la taille donnée.
 * Priorité au MP4/H.264 (seul format lu par Safari iOS) ; repli VP9/VP8 en WebM.
 */
async function createWebmSink(width: number, height: number): Promise<FrameSink> {
  const bitrate = bitrateFor(width, height);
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
  const source = new VideoSampleSource({ codec, bitrate });
  output.addVideoTrack(source);
  await output.start();

  let frameCount = 0;

  return {
    async add(src, timestampUs, durationUs) {
      const sample = new VideoSample(src, {
        timestamp: timestampUs / 1_000_000,
        duration: Math.max(1, durationUs) / 1_000_000,
      });
      await source.add(sample, { keyFrame: frameCount % 60 === 0 });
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
      };
    },
  };
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas indisponible.");
  return { canvas, ctx };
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
  const Decoder = (globalThis as unknown as { ImageDecoder: any }).ImageDecoder;
  const decoder = new Decoder({ data: await file.arrayBuffer(), type: "image/gif" });
  await decoder.tracks.ready;
  await decoder.completed;
  const track = decoder.tracks.selectedTrack;
  const count: number = Math.max(1, track?.frameCount ?? 1);

  const first = await decoder.decode({ frameIndex: 0 });
  const srcW = first.image.displayWidth;
  const srcH = first.image.displayHeight;
  const { width, height, rect } = resolveOutputSize(srcW, srcH, crop);

  const { canvas, ctx } = makeCanvas(width, height);
  const sink = await createWebmSink(width, height);

  let timestampUs = 0;
  try {
    for (let i = 0; i < count; i++) {
      const { image } = i === 0 ? first : await decoder.decode({ frameIndex: i });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);
      const durationUs = Math.min(2_000_000, Math.max(20_000, image.duration ?? 100_000));
      sink.add(canvas, timestampUs, durationUs);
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

/**
 * Recompresse une vidéo en WebM : les frames sont lues via
 * MediaStreamTrackProcessor quand il existe, sinon par balayage temporel du
 * <video> (Safari/Firefox), puis encodées une à une, avec recadrage optionnel.
 */
export async function encodeVideoWithWebCodecs(
  file: File,
  crop?: CropSpec | null,
): Promise<EncodedVideo> {
  if (!webCodecsAvailable()) {
    throw new Error("WebCodecs indisponible.");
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
    const sink = await createWebmSink(width, height);

    if (trackProcessorAvailable()) {
      const stream = (
        video as HTMLVideoElement & { captureStream: () => MediaStream }
      ).captureStream();
      const [track] = stream.getVideoTracks();
      if (!track) throw new Error("Flux vidéo indisponible.");
      const Processor = (globalThis as unknown as { MediaStreamTrackProcessor: any })
        .MediaStreamTrackProcessor;
      const reader = new Processor({ track }).readable.getReader();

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
        const frame = value as VideoFrame;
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
      stream.getTracks().forEach((t) => t.stop());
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
