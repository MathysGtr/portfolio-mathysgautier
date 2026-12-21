import { useCallback, useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MAX_IMAGE_LONG_SIDE, drawDownscaled, type CropSpec } from "@/lib/media-encode";
import { IMAGE_DECODE_ERROR_MESSAGE } from "@/lib/article-image";

export type CropFormat = {
  id: "original" | "square" | "landscape" | "portrait";
  label: string;
  width: number;
  height: number;
};

/** « Original » : ratio de la source, sans gabarit (largeur et hauteur ignorées). */
export const CROP_FORMATS: CropFormat[] = [
  { id: "original", label: "Original", width: 0, height: 0 },
  { id: "square", label: "Carrée · 1200×1200", width: 1200, height: 1200 },
  { id: "landscape", label: "Horizontale · 1200×800", width: 1200, height: 800 },
  { id: "portrait", label: "Verticale · 800×1200", width: 800, height: 1200 },
];

/** Résultat validé : image déjà recadrée, ou fichier animé + zone à appliquer à l'encodage. */
export type CropResult =
  | { kind: "image"; file: File }
  | { kind: "media"; file: File; crop: CropSpec | null };

function isGifFile(file: File): boolean {
  return file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");
}

function isVideoFile(file: File): boolean {
  return file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name);
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    throw new Error(IMAGE_DECODE_ERROR_MESSAGE);
  }
}

function canvasToUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("Aperçu impossible.")),
      "image/png",
    ),
  );
}

/** Première frame d'un GIF, en image fixe (aperçu non animé dans l'éditeur). */
async function gifPoster(file: File): Promise<string | null> {
  const Decoder = (globalThis as unknown as { ImageDecoder?: any }).ImageDecoder;
  if (!Decoder) return null;
  try {
    const decoder = new Decoder({ data: await file.arrayBuffer(), type: "image/gif" });
    await decoder.tracks.ready;
    await decoder.completed;
    const { image } = await decoder.decode({ frameIndex: 0 });
    const canvas = document.createElement("canvas");
    canvas.width = image.displayWidth;
    canvas.height = image.displayHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0);
    image.close?.();
    decoder.close?.();
    return await canvasToUrl(canvas);
  } catch {
    return null;
  }
}

/** Frame représentative d'une vidéo (début de séquence). */
async function videoPoster(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = objectUrl;
  video.muted = true;
  video.playsInline = true;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("Vidéo illisible."));
    });
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      video.currentTime = Math.min(0.2, (video.duration || 1) / 4);
      // Certaines vidéos n'émettent pas onseeked : on n'attend pas indéfiniment.
      setTimeout(resolve, 800);
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx || !canvas.width) return null;
    ctx.drawImage(video, 0, 0);
    return await canvasToUrl(canvas);
  } catch {
    return null;
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(objectUrl);
  }
}

/** Intersection de la zone sélectionnée avec les bords réels du média : on ne crée jamais de vide. */
function clampArea(area: Area, natural: { w: number; h: number }) {
  const x = Math.max(0, Math.round(area.x));
  const y = Math.max(0, Math.round(area.y));
  const right = Math.min(natural.w, Math.round(area.x + area.width));
  const bottom = Math.min(natural.h, Math.round(area.y + area.height));
  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
}

/** Allègement : on réduit la résolution si elle dépasse le gabarit, jamais le contenu ; aucun agrandissement. */
function outputSize(rect: { width: number; height: number }, format: CropFormat) {
  const scale =
    format.id === "original"
      ? Math.min(1, MAX_IMAGE_LONG_SIDE / Math.max(rect.width, rect.height))
      : Math.min(1, format.width / rect.width, format.height / rect.height);
  return {
    width: Math.max(1, Math.round(rect.width * scale)),
    height: Math.max(1, Math.round(rect.height * scale)),
    scale,
  };
}

async function exportCrop(
  src: string,
  rect: { x: number; y: number; width: number; height: number },
  out: { width: number; height: number },
): Promise<File> {
  const img = await loadImage(src);
  // PNG sans perte : la seule passe avec perte est l'encodage WebP qui suit.
  const canvas = drawDownscaled(img, rect, out.width, out.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Recadrage impossible.");
  return new File([blob], "recadrage.png", { type: "image/png" });
}

export function ImageCropDialog({
  file,
  onCancel,
  onCropped,
}: {
  file: File | null;
  onCancel: () => void;
  onCropped: (result: CropResult) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [format, setFormat] = useState<CropFormat>(CROP_FORMATS[0]!);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const boxRef = useRef<HTMLDivElement>(null);

  const animated = !!file && (isGifFile(file) || isVideoFile(file));

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [src]);

  useEffect(() => {
    if (!file) {
      setSrc(null);
      setNaturalSize(null);
      setLoadError(null);
      return;
    }
    let cancelled = false;
    let url: string | null = null;
    setSrc(null);
    setLoadError(null);
    setCrop({ x: 0, y: 0 });
    setArea(null);
    setNaturalSize(null);

    (async () => {
      const poster = isGifFile(file)
        ? await gifPoster(file)
        : isVideoFile(file)
          ? await videoPoster(file)
          : null;
      url = poster ?? URL.createObjectURL(file);
      if (cancelled) {
        URL.revokeObjectURL(url);
        return;
      }
      setSrc(url);
      const img = await loadImage(url);
      if (cancelled) return;
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      setFormat(CROP_FORMATS[0]!);
    })().catch(() => {
      if (!cancelled) {
        setLoadError(
          isGifFile(file) || isVideoFile(file) ? "Aperçu impossible." : IMAGE_DECODE_ERROR_MESSAGE,
        );
      }
    });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleAreaChange = useCallback((_: Area, pixels: Area) => setArea(pixels), []);

  // Cadre de recadrage : gabarit du format (ou ratio de la source), ajusté à la zone d'aperçu.
  const frame =
    format.id === "original"
      ? { width: naturalSize?.w ?? 1, height: naturalSize?.h ?? 1 }
      : format;
  const cropSize =
    box.w && box.h
      ? (() => {
          const s = Math.min(box.w / frame.width, box.h / frame.height);
          return { width: Math.round(frame.width * s), height: Math.round(frame.height * s) };
        })()
      : null;

  // Zoom minimum = média entier visible dans le cadre (« contain »), donc aucun recadrage subi.
  const minZoom =
    naturalSize && cropSize && box.w && box.h
      ? (() => {
          const fit = Math.min(box.w / naturalSize.w, box.h / naturalSize.h);
          const dispW = naturalSize.w * fit;
          const dispH = naturalSize.h * fit;
          return Math.min(cropSize.width / dispW, cropSize.height / dispH);
        })()
      : 1;
  const maxZoom = minZoom * 5;

  useEffect(() => {
    setZoom(minZoom);
  }, [minZoom, format.id]);

  const rect = area && naturalSize ? clampArea(area, naturalSize) : null;
  const out = rect ? outputSize(rect, format) : null;

  async function handleValidate() {
    if (!src || !rect || !out || !file || !naturalSize) return;
    setBusy(true);
    try {
      // « Original » sans zoom : le fichier source part tel quel vers l'encodage.
      const untouched =
        format.id === "original" &&
        rect.x <= 1 &&
        rect.y <= 1 &&
        rect.width >= naturalSize.w - 2 &&
        rect.height >= naturalSize.h - 2;
      if (animated) {
        onCropped({
          kind: "media",
          file,
          crop: untouched ? null : { rect, outWidth: out.width, outHeight: out.height },
        });
      } else if (untouched) {
        onCropped({ kind: "image", file });
      } else {
        onCropped({ kind: "image", file: await exportCrop(src, rect, out) });
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Recadrage impossible.");
    } finally {
      setBusy(false);
    }
  }

  // Aperçu en direct : l'image est repositionnée selon la zone recadrée courante.
  const previewWidth = 160;
  const previewScale = rect ? previewWidth / rect.width : 1;
  const previewHeight = rect ? (previewWidth * rect.height) / rect.width : 100;

  return (
    <Dialog open={!!file} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{animated ? "Recadrer la vidéo" : "Recadrer l’image"}</DialogTitle>
          <DialogDescription>
            Au zoom minimum, le média est entier : zoomez seulement si vous voulez cadrer plus
            serré.
            {animated &&
              " L’aperçu est figé sur une frame ; le recadrage s’applique à toute la séquence."}
          </DialogDescription>
        </DialogHeader>

        {loadError && (
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {CROP_FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                f.id === format.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div
            ref={boxRef}
            className="relative h-[320px] w-full overflow-hidden rounded-md bg-muted"
          >
            {src ? (
              <Cropper
                image={src}
                crop={crop}
                zoom={zoom}
                aspect={frame.width / frame.height}
                {...(cropSize ? { cropSize } : {})}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropAreaChange={handleAreaChange}
                objectFit="contain"
                minZoom={minZoom}
                maxZoom={maxZoom}
                zoomWithScroll
                restrictPosition={false}
              />
            ) : (
              <p className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
                Préparation de l’aperçu…
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Aperçu</p>
            <div
              className="relative overflow-hidden rounded-md border bg-muted"
              style={{ width: previewWidth, height: previewHeight }}
            >
              {src && rect && naturalSize && (
                <img
                  src={src}
                  alt=""
                  className="absolute max-w-none"
                  style={{
                    width: naturalSize.w * previewScale,
                    height: naturalSize.h * previewScale,
                    left: -rect.x * previewScale,
                    top: -rect.y * previewScale,
                  }}
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {out ? `${out.width}×${out.height}` : "—"}
              {out && out.scale < 1 && " (allégé)"}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Zoom</Label>
          <Slider
            value={[Math.min(Math.max(zoom, minZoom), maxZoom)]}
            min={minZoom}
            max={maxZoom}
            step={(maxZoom - minZoom) / 100 || 0.01}
            onValueChange={(v) => setZoom(v[0] ?? minZoom)}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="button" onClick={handleValidate} disabled={!rect || busy}>
            {busy ? "Traitement…" : "Valider le recadrage"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
