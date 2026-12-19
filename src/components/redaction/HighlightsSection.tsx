import { useEffect, useRef, useState } from "react";
import { useMediaUrl } from "@/hooks/use-media-url";
import { supabase } from "@/integrations/supabase/client";
import {
  uploadArticleMedia,
  validateImageFile,
  ACCEPTED_UPLOAD_ACCEPT,
  type CropSpec,
  loadMediaBlob,
} from "@/lib/article-image";
import { ImageCropDialog } from "@/components/redaction/ImageCropDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export type HighlightContentType = "article" | "instagram" | "podcast";

export type Highlight = {
  id: string;
  content_type: string;
  content_id: string;
  title: string;
  description: string | null;
  project_presentation: string | null;
  image_url: string | null;
  image_credit: string | null;
  image_alt: string | null;
  image_width: number | null;
  image_height: number | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export const HIGHLIGHT_TYPES: { value: HighlightContentType; label: string }[] = [
  { value: "article", label: "Article" },
  { value: "instagram", label: "Instagram" },
  { value: "podcast", label: "Podcast" },
];

const empty = {
  content_type: "article" as HighlightContentType,
  content_id: "",
  title: "",
  description: "",
  project_presentation: "",
  image_url: "",
  image_credit: "",
  image_alt: "",
  is_published: false,
  display_order: 0,
};

function isVideoUrl(url: string): boolean {
  return /\.(webm|mp4|mov)(\?|$)/i.test(url);
}

export function HighlightsSection() {
  const [rows, setRows] = useState<Highlight[] | null>(null);
  const [editing, setEditing] = useState<Highlight | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    const { data, error } = await supabase
      .from("highlights")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as Highlight[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("highlights").delete().eq("id", deleteId);
    if (error) {
      toast.error("Suppression échouée : " + error.message);
    } else {
      toast.success("Highlight supprimé");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Highlights{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter un highlight
        </Button>
      </div>

      <div className="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Ordre</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows === null ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  Chargement…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  Aucun highlight pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell className="text-sm">
                    {HIGHLIGHT_TYPES.find((t) => t.value === r.content_type)?.label ??
                      r.content_type}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.display_order}</TableCell>
                  <TableCell>
                    {r.is_published ? (
                      <Badge>Publié</Badge>
                    ) : (
                      <Badge variant="secondary">Brouillon</Badge>
                    )}
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditing(r)}>
                      Modifier
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setDeleteId(r.id)}>
                      Supprimer
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {(creating || editing) && (
        <HighlightForm
          initial={editing ?? null}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            setCreating(false);
            setEditing(null);
            load();
          }}
        />
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce highlight ?</AlertDialogTitle>
            <AlertDialogDescription>Cette action est définitive.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type Option = { id: string; label: string };

function HighlightForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Highlight | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          content_type: initial.content_type as HighlightContentType,
          content_id: initial.content_id,
          title: initial.title,
          description: initial.description ?? "",
          project_presentation: initial.project_presentation ?? "",
          image_url: initial.image_url ?? "",
          image_credit: initial.image_credit ?? "",
          image_alt: initial.image_alt ?? "",
          is_published: initial.is_published,
          display_order: initial.display_order,
        }
      : { ...empty },
  );
  const previewUrl = useMediaUrl(form.image_url);
  // Dimensions du visuel, valables seulement pour l'adresse à laquelle elles ont été mesurées.
  const [mediaSize, setMediaSize] = useState<{ url: string; width: number; height: number } | null>(
    initial?.image_url && initial.image_width && initial.image_height
      ? { url: initial.image_url, width: initial.image_width, height: initial.image_height }
      : null,
  );
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const type = form.content_type;
      const res =
        type === "article"
          ? await supabase
              .from("articles")
              .select("id,title,date")
              .eq("is_published", true)
              .order("date", { ascending: false })
          : type === "instagram"
            ? await supabase
                .from("instagram_posts")
                .select("id,title,date")
                .eq("is_published", true)
                .order("date", { ascending: false })
            : await supabase
                .from("podcast_episodes")
                .select("id,title,date")
                .eq("is_published", true)
                .order("date", { ascending: false });
      if (cancelled) return;
      if (res.error) {
        toast.error("Erreur de chargement des contenus : " + res.error.message);
        return;
      }
      setOptions(
        (res.data ?? []).map((r: { id: string; title: string; date: string | null }) => ({
          id: r.id,
          label: r.date ? `${r.title} — ${new Date(r.date).toLocaleDateString("fr-FR")}` : r.title,
        })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [form.content_type]);

  async function uploadPicked(file: File, crop?: CropSpec | null) {
    setImageError(null);
    setUploading(true);
    try {
      const { url, width, height } = await uploadArticleMedia(file, crop);
      setForm((f) => ({ ...f, image_url: url }));
      setMediaSize(width && height ? { url, width, height } : null);
    } catch (err) {
      setImageError(
        "Envoi impossible" + (err instanceof Error && err.message ? ` : ${err.message}` : "."),
      );
    } finally {
      setUploading(false);
    }
  }

  function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      setImageError(invalid);
      return;
    }
    setImageError(null);
    setCropFile(file);
  }

  /** Rouvre l'éditeur de recadrage sur le média déjà enregistré. */
  async function editCurrentImage() {
    if (!form.image_url) return;
    setImageError(null);
    setUploading(true);
    try {
      const blob = await loadMediaBlob(form.image_url);
      const urlExt = (form.image_url.split("?")[0]?.split(".").pop() ?? "").toLowerCase();
      const known = ["webm", "mp4", "mov", "gif", "png", "jpg", "jpeg", "webp"];
      const ext = known.includes(urlExt) ? urlExt : blob.type.startsWith("video/") ? "webm" : "png";
      const type = blob.type || (ext === "webm" ? "video/webm" : "image/png");
      setCropFile(new File([blob], `media-actuel.${ext}`, { type }));
    } catch (err) {
      setImageError(
        "Modification impossible" +
          (err instanceof Error && err.message ? ` : ${err.message}` : "."),
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.content_id) {
      toast.error("Sélectionne le contenu à mettre en avant.");
      return;
    }
    setSaving(true);
    const payload = {
      content_type: form.content_type,
      content_id: form.content_id,
      title: form.title.trim(),
      description: form.description.trim() || null,
      project_presentation: form.project_presentation.trim() || null,
      image_url: form.image_url || null,
      image_credit: form.image_credit.trim() || null,
      image_alt: form.image_alt.trim() || null,
      image_width: mediaSize && mediaSize.url === form.image_url ? mediaSize.width : null,
      image_height: mediaSize && mediaSize.url === form.image_url ? mediaSize.height : null,
      is_published: form.is_published,
      display_order: Number(form.display_order) || 0,
    };
    const req = initial
      ? supabase.from("highlights").update(payload).eq("id", initial.id)
      : supabase.from("highlights").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Highlight modifié" : "Highlight créé");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier le highlight" : "Nouveau highlight"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Type de contenu</Label>
              <Select
                value={form.content_type}
                onValueChange={(v) =>
                  setForm({ ...form, content_type: v as HighlightContentType, content_id: "" })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HIGHLIGHT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="h-order">Ordre d’affichage</Label>
              <Input
                id="h-order"
                type="number"
                value={form.display_order}
                onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Contenu mis en avant</Label>
            <Select
              value={form.content_id}
              onValueChange={(v) => setForm({ ...form, content_id: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un contenu publié" />
              </SelectTrigger>
              <SelectContent>
                {options.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {options.length === 0 && (
              <p className="text-xs text-muted-foreground">Aucun contenu publié de ce type.</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="h-title">Titre</Label>
            <Input
              id="h-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="h-desc">Description</Label>
            <Textarea
              id="h-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="h-pres">Présentation du projet</Label>
            <Textarea
              id="h-pres"
              rows={6}
              value={form.project_presentation}
              onChange={(e) => setForm({ ...form, project_presentation: e.target.value })}
            />
          </div>

          <div className="space-y-3 rounded-md border border-border p-4">
            <Label htmlFor="h-image">
              Image (PNG, JPG, GIF — 5 Mo max ; MP4, MOV, WebM — compressés)
            </Label>
            <input
              ref={fileInputRef}
              id="h-image"
              type="file"
              accept={ACCEPTED_UPLOAD_ACCEPT}
              className="hidden"
              onChange={handleImagePick}
            />
            {form.image_url ? (
              <div className="flex items-start gap-4">
                {isVideoUrl(form.image_url) ? (
                  <video
                    src={previewUrl || undefined}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="h-24 w-32 rounded-md border border-border object-cover"
                  />
                ) : (
                  <img
                    src={previewUrl || undefined}
                    alt={form.image_alt || "Aperçu du média"}
                    className="h-24 w-32 rounded-md border border-border object-cover"
                  />
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? "Traitement…" : "Remplacer"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={editCurrentImage}
                  >
                    Modifier
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm({ ...form, image_url: "", image_credit: "", image_alt: "" })
                    }
                  >
                    Retirer
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? "Traitement…" : "Choisir un média"}
              </Button>
            )}
            {imageError && <p className="text-xs text-destructive">{imageError}</p>}

            <ImageCropDialog
              file={cropFile}
              onCancel={() => setCropFile(null)}
              onCropped={async (result) => {
                setCropFile(null);
                await uploadPicked(result.file, result.kind === "media" ? result.crop : null);
              }}
            />

            {form.image_url && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="h-credit">Crédit</Label>
                  <Input
                    id="h-credit"
                    value={form.image_credit}
                    onChange={(e) => setForm({ ...form, image_credit: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="h-alt">Texte alternatif</Label>
                  <Input
                    id="h-alt"
                    value={form.image_alt}
                    onChange={(e) => setForm({ ...form, image_alt: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <label className="flex items-center gap-3">
            <Switch
              checked={form.is_published}
              onCheckedChange={(v) => setForm({ ...form, is_published: v })}
            />
            <span className="text-sm">Publié</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving || uploading}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
