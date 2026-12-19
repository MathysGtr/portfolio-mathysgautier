import { decodeEditorialText, cleanEditorialUrl } from "@/lib/editorial-cleanup";
import { Link } from "@tanstack/react-router";
import { useMediaUrl } from "@/hooks/use-media-url";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { fetchArticleMetadata } from "@/lib/fetch-article-metadata.functions";
import {
  uploadArticleMedia,
  validateImageFile,
  ACCEPTED_UPLOAD_ACCEPT,
  type ArticleMediaKind,
  type CropSpec,
  loadMediaBlob,
  measureStoredMedia,
} from "@/lib/article-image";
const ImageCropDialog = lazy(() =>
  import("@/components/redaction/ImageCropDialog").then((m) => ({ default: m.ImageCropDialog })),
);
const MfaSetup = lazy(() => import("@/components/MfaSetup").then((m) => ({ default: m.MfaSetup })));


import { Loader2 } from "lucide-react";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { ContentViewsCell } from "@/components/redaction/ContentViews";
import { Req, normalizeDatawrapperUrl, normalizeSiteUrl, parseInstagramEmbed, parseDatawrapperEmbed, type Article, type MediaOutlet, type Chart, type Dataviz } from "./shared";

/* ---------------- Articles ---------------- */

/** Articles dont les dimensions ont déjà été mesurées (ou tentées) pendant cette session. */
const measuredArticles = new Set<string>();

const emptyArticle = {
  title: "",
  excerpt: "",
  href: "",
  date: "",
  outlet: "parisien",
  section: "",
  access: "Gratuit",
  favorite: false,
  coauthor: "",
  is_published: false,
  image_url: "",
  image_credit: "",
  image_alt: "",
  media_type: "image" as ArticleMediaKind,
};

export function ArticlesSection() {
  const [rows, setRows] = useState<Article[] | null>(null);
  const [outlets, setOutlets] = useState<MediaOutlet[]>([]);
  const [editing, setEditing] = useState<Article | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function loadOutlets() {
    const { data, error } = await supabase
      .from("media_outlets")
      .select("*")
      .contains("content_type", ["articles"]);
    if (error) {
      toast.error("Erreur médias : " + error.message);
      return;
    }
    setOutlets(data as MediaOutlet[]);
  }

  async function load() {
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .order("date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as Article[]);
  }

  useEffect(() => {
    load();
    loadOutlets();
  }, []);

  // Rattrapage : dimensions manquantes des visuels publiés, mesurées une fois, en arrière-plan.
  useEffect(() => {
    if (!rows) return;
    let cancelled = false;
    void (async () => {
      for (const row of rows) {
        if (cancelled) return;
        if (!row.is_published || !row.image_url || (row.image_width && row.image_height)) continue;
        if (measuredArticles.has(row.id)) continue;
        measuredArticles.add(row.id);
        try {
          const size = await measureStoredMedia(
            row.image_url,
            row.media_type === "video" ? "video" : "image",
          );
          if (!size) continue;
          const { error } = await supabase
            .from("articles")
            .update({ image_width: size.width, image_height: size.height })
            .eq("id", row.id);
          if (error || cancelled) continue;
          setRows(
            (prev) =>
              prev?.map((r) =>
                r.id === row.id ? { ...r, image_width: size.width, image_height: size.height } : r,
              ) ?? null,
          );
        } catch {
          // Média illisible : l'affichage retombe sur ses dimensions naturelles.
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [rows]);

  const outletTitle = (slug: string) => outlets.find((o) => o.slug === slug)?.title ?? slug;

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("articles").delete().eq("id", deleteId);
    if (error) {
      toast.error("Suppression échouée : " + error.message);
    } else {
      toast.success("Article supprimé");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Articles{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter un article
        </Button>
      </div>

      <div className="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Média</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Vues</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows === null ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                  Chargement…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                  Aucun article pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {outletTitle(r.outlet)}
                  </TableCell>
                  <TableCell>
                    {r.is_published ? (
                      <Badge>Publié</Badge>
                    ) : (
                      <Badge variant="secondary">Brouillon</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.date ?? "—"}</TableCell>
                  <TableCell>
                    <ContentViewsCell contentType="article" contentId={r.id} title={r.title} />
                  </TableCell>
                  <TableCell className="text-right space-x-2">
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
        <ArticleForm
          initial={editing ?? null}
          outlets={outlets}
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
            <AlertDialogTitle>Supprimer cet article ?</AlertDialogTitle>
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


function ArticleForm({
  initial,
  outlets,
  onClose,
  onSaved,
}: {
  initial: Article | null;
  outlets: MediaOutlet[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          title: initial.title,
          excerpt: initial.excerpt ?? "",
          href: initial.href ?? "",
          date: initial.date ?? "",
          outlet: initial.outlet,
          section: initial.section ?? "",
          access: initial.access,
          favorite: initial.favorite,
          coauthor: initial.coauthor ?? "",
          is_published: initial.is_published,
          image_url: initial.image_url ?? "",
          image_credit: initial.image_credit ?? "",
          image_alt: initial.image_alt ?? "",
          media_type: (initial.media_type as ArticleMediaKind) ?? "image",
        }
      : { ...emptyArticle },
  );
  const previewUrl = useMediaUrl(form.image_url);
  const [mediaSize, setMediaSize] = useState<{ width: number; height: number } | null>(
    initial?.image_width && initial.image_height
      ? { width: initial.image_width, height: initial.image_height }
      : null,
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [metaMessage, setMetaMessage] = useState<string | null>(null);
  const lastFetchedUrl = useRef<string | null>(null);
  const fetchMeta = useServerFn(fetchArticleMetadata);

  async function uploadPicked(file: File, crop?: CropSpec | null) {
    setImageError(null);
    setUploading(true);
    try {
      const { url, mediaType, width, height } = await uploadArticleMedia(file, crop);
      setForm((f) => ({ ...f, image_url: url, media_type: mediaType }));
      setMediaSize(width && height ? { width, height } : null);
    } catch (err) {
      setImageError(
        "Envoi impossible" + (err instanceof Error && err.message ? ` : ${err.message}` : "."),
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      setImageError(invalid);
      return;
    }
    setImageError(null);
    // Images, GIF et vidéos passent tous par l'éditeur de recadrage.
    setCropFile(file);
  }

  function removeImage() {
    setForm((f) => ({ ...f, image_url: "", image_credit: "", image_alt: "", media_type: "image" }));
    setMediaSize(null);
    setImageError(null);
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

  async function handleHrefBlur() {
    const url = form.href.trim();
    if (!url) return;
    if (url === lastFetchedUrl.current) return;
    try {
      new URL(url);
    } catch {
      return;
    }
    lastFetchedUrl.current = url;
    setFetchingMeta(true);
    setMetaMessage(null);
    try {
      const meta = await fetchMeta({ data: { url } });
      setForm((f) => ({
        ...f,
        title: meta.title ?? f.title,
        excerpt: meta.excerpt ?? f.excerpt,
        date: meta.date ?? f.date,
      }));
      if (!meta.title && !meta.excerpt && !meta.date) {
        setMetaMessage("Aucune métadonnée trouvée — saisie manuelle possible.");
      } else {
        setMetaMessage("Champs pré-remplis depuis la page.");
      }
    } catch (err) {
      setMetaMessage(
        "Récupération impossible — saisie manuelle possible." +
          (err instanceof Error && err.message ? ` (${err.message})` : ""),
      );
    } finally {
      setFetchingMeta(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.date) {
      toast.error("La date de publication est obligatoire.");
      return;
    }

    if (form.image_url && !form.image_credit.trim()) {
      toast.error("Le crédit est obligatoire avec un média.");
      return;
    }
    if (form.image_url && form.media_type === "image" && !form.image_alt.trim()) {
      toast.error("Le texte alternatif est obligatoire avec une image.");
      return;
    }

    setSaving(true);
    const payload = {
      title: decodeEditorialText(form.title),
      excerpt: decodeEditorialText(form.excerpt) || null,
      href: cleanEditorialUrl(form.href) || null,
      date: form.date,
      outlet: form.outlet,
      section: form.outlet === "citoyens" ? form.section || null : null,
      access: form.access,
      favorite: form.favorite,
      coauthor: form.coauthor.trim() || null,
      is_published: form.is_published,
      image_url: form.image_url || null,
      image_credit: form.image_url ? form.image_credit.trim() : null,
      image_alt: form.image_url ? form.image_alt.trim() || null : null,
      media_type: form.image_url ? form.media_type : "image",
      image_width: form.image_url ? (mediaSize?.width ?? null) : null,
      image_height: form.image_url ? (mediaSize?.height ?? null) : null,
    };

    const req = initial
      ? supabase.from("articles").update(payload).eq("id", initial.id)
      : supabase.from("articles").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Article modifié" : "Article créé");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier l'article" : "Nouvel article"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="a-title">
              Titre
              <Req />
            </Label>
            <Input
              id="a-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="a-excerpt">Extrait</Label>
            <Textarea
              id="a-excerpt"
              rows={3}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="a-href">Lien externe</Label>
              {fetchingMeta && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Récupération…
                </span>
              )}
            </div>
            <Input
              id="a-href"
              type="url"
              value={form.href}
              onChange={(e) => setForm({ ...form, href: e.target.value })}
              onBlur={handleHrefBlur}
              placeholder="https://…"
            />
            {metaMessage && !fetchingMeta && (
              <p className="text-xs text-muted-foreground">{metaMessage}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="a-date">
              Date
              <Req />
            </Label>
            <Input
              id="a-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                Média
                <Req />
              </Label>
              <Select value={form.outlet} onValueChange={(v) => setForm({ ...form, outlet: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un média" />
                </SelectTrigger>
                <SelectContent>
                  {outlets.map((o) => (
                    <SelectItem key={o.id} value={o.slug}>
                      {o.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>
                Accès
                <Req />
              </Label>
              <Select value={form.access} onValueChange={(v) => setForm({ ...form, access: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Gratuit">Gratuit</SelectItem>
                  <SelectItem value="Premium">Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {form.outlet === "citoyens" && (
            <div className="space-y-2">
              <Label>Section</Label>
              <Select
                value={form.section || "none"}
                onValueChange={(v) => setForm({ ...form, section: v === "none" ? "" : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  <SelectItem value="Articles">Articles</SelectItem>
                  <SelectItem value="Dossiers">Dossiers</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="a-coauthor">Écrit avec</Label>
            <Input
              id="a-coauthor"
              value={form.coauthor}
              onChange={(e) => setForm({ ...form, coauthor: e.target.value })}
              placeholder="Autres auteurs, séparés par des virgules"
            />
          </div>

          <div className="space-y-3 rounded-md border border-border p-4">
            <Label htmlFor="a-image">
              Média (PNG, JPG, GIF — 5 Mo max, convertis en WebP ; MP4, MOV, WebM — compressés, 50
              Mo max)
            </Label>
            <input
              ref={fileInputRef}
              id="a-image"
              type="file"
              accept={ACCEPTED_UPLOAD_ACCEPT}
              className="hidden"
              onChange={handleImagePick}
            />
            {form.image_url ? (
              <div className="flex items-start gap-4">
                {form.media_type === "video" ? (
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
                  <Button type="button" variant="outline" size="sm" onClick={removeImage}>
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
            {uploading && (
              <p className="text-xs text-muted-foreground">
                Conversion et envoi en cours — la compression vidéo se fait en temps réel.
              </p>
            )}
            {imageError && <p className="text-xs text-destructive">{imageError}</p>}

            <Suspense fallback={null}>
            <ImageCropDialog
              file={cropFile}
              onCancel={() => setCropFile(null)}
              onCropped={async (result) => {
                setCropFile(null);
                await uploadPicked(result.file, result.kind === "media" ? result.crop : null);
              }}
            />
            </Suspense>

            {form.image_url && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="a-image-credit">
                    Crédit
                    <Req />
                  </Label>
                  <Input
                    id="a-image-credit"
                    required
                    value={form.image_credit}
                    onChange={(e) => setForm({ ...form, image_credit: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="a-image-alt">
                    Texte alternatif
                    {form.media_type === "image" ? <Req /> : " (optionnel)"}
                  </Label>
                  <Input
                    id="a-image-alt"
                    required={form.media_type === "image"}
                    value={form.image_alt}
                    onChange={(e) => setForm({ ...form, image_alt: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2">
              <Switch
                checked={form.favorite}
                onCheckedChange={(v) => setForm({ ...form, favorite: v })}
              />
              <span className="text-sm">Coup de cœur</span>
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={form.is_published}
                onCheckedChange={(v) => setForm({ ...form, is_published: v })}
              />
              <span className="text-sm">Publié</span>
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

