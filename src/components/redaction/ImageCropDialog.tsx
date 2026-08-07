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
import type { CropSpec } from "@/lib/media-encode";

export type CropFormat = {
  id: "square" | "landscape" | "portrait";
  label: string;
  width: number;
  height: number;
};

export const CROP_FORMATS: CropFormat[] = [
  { id: "square", label: "Carrée · 480×480", width: 480, height: 480 },
  { id: "landscape", label: "Horizontale · 480×320", width: 480, height: 320 },
  { id: "portrait", label: "Verticale · 320×480", width: 320, height: 480 },
];

/** Résultat validé : image déjà recadrée, ou fichier animé + zone à appliquer à l'encodage. */
export type CropResult =
  | { kind: "image"; file: File }
  | { kind: "media"; file: File; crop: CropSpec };

/** Format présélectionné selon l'orientation du fichier. */
function pickFormat(ratio: number): CropFormat {
  if (ratio > 1.1) return CROP_FORMATS[1]!;
  if (ratio < 0.9) return CROP_FORMATS[2]!;
  return CROP_FORMATS[0]!;
}

function isGifFile(file: File): boolean {
  return file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");
}

function isVideoFile(file: File): boolean {
  return file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name);
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

function canvasToUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("Aperçu impossible."))),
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

async function exportCrop(src: string, area: Area, format: CropFormat): Promise<File> {
  const img = await loadImage(src);
  // Jamais d'agrandissement : on plafonne la sortie à la résolution native recadrée.
  const scale = Math.min(1, area.width / format.width, area.height / format.height);
  const outW = Math.max(1, Math.round(format.width * scale));
  const outH = Math.max(1, Math.round(format.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Recadrage impossible.");
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, outW, outH);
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
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const animated = !!file && (isGifFile(file) || isVideoFile(file));

  useEffect(() => {
    if (!file) {
      setSrc(null);
      setNaturalSize(null);
      return;
    }
    let cancelled = false;
    let url: string | null = null;
    setSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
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
      setFormat(pickFormat(img.naturalWidth / img.naturalHeight));
    })();

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleAreaChange = useCallback((_: Area, pixels: Area) => setArea(pixels), []);

  // Résolution finale réelle (jamais d'agrandissement).
  const outScale = area
    ? Math.min(1, area.width / format.width, area.height / format.height)
    : 1;
  const outW = Math.max(1, Math.round(format.width * outScale));
  const outH = Math.max(1, Math.round(format.height * outScale));

  async function handleValidate() {
    if (!src || !area || !file) return;
    setBusy(true);
    try {
      if (animated) {
        onCropped({
          kind: "media",
          file,
          crop: {
            rect: {
              x: Math.round(area.x),
              y: Math.round(area.y),
              width: Math.round(area.width),
              height: Math.round(area.height),
            },
            outWidth: outW,
            outHeight: outH,
          },
        });
      } else {
        onCropped({ kind: "image", file: await exportCrop(src, area, format) });
      }
    } finally {
      setBusy(false);
    }
  }

  // Aperçu en direct : l'image est repositionnée selon la zone recadrée courante.
  const previewWidth = 160;
  const previewScale = area ? previewWidth / area.width : 1;
  const previewHeight = (previewWidth * format.height) / format.width;

  // Zoom : `objectFit="cover"` fait remplir le cadre dès le zoom minimum (plus de bandes).
  // Le minimum est donc le facteur « cover » (1 avec ce mode) et le maximum garde toujours
  // une plage utilisable, même quand la frame source est plus petite que le format visé.
  const targetRatio = format.width / format.height;
  const baseCropWidth = naturalSize
    ? naturalSize.w / naturalSize.h > targetRatio
      ? naturalSize.h * targetRatio
      : naturalSize.w
    : 0;
  const minZoom = 1; // « cover » : la frame remplit déjà entièrement le cadre
  const nativeZoom = naturalSize ? baseCropWidth / format.width : minZoom;
  // Zoomer réduit la zone recadrée : l'export plafonne déjà la sortie à la résolution native,
  // donc une plage confortable ne crée jamais d'agrandissement.
  const maxZoom = Math.min(6, Math.max(minZoom * 3, nativeZoom));

  useEffect(() => {
    setZoom((z) => Math.min(Math.max(z, minZoom), maxZoom));
  }, [minZoom, maxZoom]);


  return (
    <Dialog open={!!file} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{animated ? "Recadrer la vidéo" : "Recadrer l’image"}</DialogTitle>
          <DialogDescription>
            Glissez pour repositionner, utilisez la molette ou le curseur pour zoomer.
            {animated && " L’aperçu est figé sur une frame ; le recadrage s’applique à toute la séquence."}
          </DialogDescription>
        </DialogHeader>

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
          <div className="relative h-[320px] w-full overflow-hidden rounded-md bg-muted">
            {src ? (
              <Cropper
                image={src}
                crop={crop}
                zoom={zoom}
                aspect={format.width / format.height}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropAreaChange={handleAreaChange}
                objectFit="cover"
                minZoom={minZoom}
                maxZoom={maxZoom}
                zoomWithScroll
                restrictPosition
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
              ref={previewRef}
              className="relative overflow-hidden rounded-md border bg-muted"
              style={{ width: previewWidth, height: previewHeight }}
            >
              {src && area && naturalSize && (
                <img
                  src={src}
                  alt=""
                  className="absolute max-w-none"
                  style={{
                    width: naturalSize.w * previewScale,
                    height: naturalSize.h * previewScale,
                    left: -area.x * previewScale,
                    top: -area.y * previewScale,
                  }}
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {outW}×{outH}
              {outScale < 1 && " (résolution native)"}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Zoom</Label>
          <Slider
            value={[Math.min(Math.max(zoom, minZoom), maxZoom)]}
            min={minZoom}
            max={maxZoom}
            step={0.01}
            onValueChange={(v) => setZoom(v[0] ?? minZoom)}
          />

        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="button" onClick={handleValidate} disabled={!area || busy}>
            {busy ? "Traitement…" : "Valider le recadrage"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
