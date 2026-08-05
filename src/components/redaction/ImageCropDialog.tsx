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

/** Format présélectionné selon l'orientation du fichier. */
function pickFormat(ratio: number): CropFormat {
  if (ratio > 1.1) return CROP_FORMATS[1]!;
  if (ratio < 0.9) return CROP_FORMATS[2]!;
  return CROP_FORMATS[0]!;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

async function exportCrop(
  src: string,
  area: Area,
  format: CropFormat,
): Promise<File> {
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
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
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
  onCropped: (cropped: File) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [format, setFormat] = useState<CropFormat>(CROP_FORMATS[0]!);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!file) {
      setSrc(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setSrc(url);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    loadImage(url).then((img) => {
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      setFormat(pickFormat(img.naturalWidth / img.naturalHeight));
    });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleAreaChange = useCallback((_: Area, pixels: Area) => setArea(pixels), []);

  async function handleValidate() {
    if (!src || !area) return;
    setBusy(true);
    try {
      onCropped(await exportCrop(src, area, format));
    } finally {
      setBusy(false);
    }
  }

  // Aperçu en direct : l'image est repositionnée selon la zone recadrée courante.
  const previewWidth = 160;
  const previewScale = area ? previewWidth / area.width : 1;
  const previewHeight = (previewWidth * format.height) / format.width;

  // Zoom max : jamais au-delà de la résolution native de la zone recadrée.
  const targetRatio = format.width / format.height;
  const baseCropWidth = naturalSize
    ? naturalSize.w / naturalSize.h > targetRatio
      ? naturalSize.h * targetRatio
      : naturalSize.w
    : 0;
  const maxZoom = naturalSize
    ? Math.min(5, Math.max(1, baseCropWidth / format.width))
    : 1;

  useEffect(() => {
    setZoom((z) => Math.min(z, maxZoom));
  }, [maxZoom]);


  // Résolution finale réelle (jamais d'agrandissement).
  const outScale = area
    ? Math.min(1, area.width / format.width, area.height / format.height)
    : 1;
  const outW = Math.max(1, Math.round(format.width * outScale));
  const outH = Math.max(1, Math.round(format.height * outScale));


  return (
    <Dialog open={!!file} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Recadrer l’image</DialogTitle>
          <DialogDescription>
            Glissez pour repositionner, utilisez la molette ou le curseur pour zoomer.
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
            {src && (
              <Cropper
                image={src}
                crop={crop}
                zoom={zoom}
                aspect={format.width / format.height}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropAreaChange={handleAreaChange}
                minZoom={1}
                maxZoom={maxZoom}
                zoomWithScroll
                restrictPosition
              />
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
            value={[Math.min(zoom, maxZoom)]}
            min={1}
            max={maxZoom}
            step={0.01}
            onValueChange={(v) => setZoom(v[0] ?? 1)}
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
