import { Link } from "@tanstack/react-router";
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

export function InstagramSection() {
  const [rows, setRows] = useState<InstagramPost[] | null>(null);
  const [outlets, setOutlets] = useState<MediaOutlet[]>([]);
  const [editing, setEditing] = useState<InstagramPost | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function loadOutlets() {
    const { data, error } = await supabase
      .from("media_outlets")
      .select("*")
      .contains("content_type", ["instagram"]);
    if (error) {
      toast.error("Erreur médias : " + error.message);
      return;
    }
    setOutlets(data as MediaOutlet[]);
  }

  async function load() {
    const { data, error } = await supabase
      .from("instagram_posts")
      .select("*")
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as InstagramPost[]);
  }

  useEffect(() => {
    load();
    loadOutlets();
  }, []);

  const outletTitle = (slug: string | null) =>
    (slug && outlets.find((o) => o.slug === slug)?.title) || slug || "—";

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("instagram_posts").delete().eq("id", deleteId);
    if (error) {
      toast.error("Suppression échouée : " + error.message);
    } else {
      toast.success("Post supprimé");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Instagram{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter un post
        </Button>
      </div>

      <div className="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Média</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Statut</TableHead>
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
                  Aucun post pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell className="text-sm">{outletTitle(r.outlet)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {r.date ? new Date(r.date).toLocaleDateString("fr-FR") : "—"}
                  </TableCell>
                  <TableCell>
                    {r.is_published ? (
                      <Badge>Publié</Badge>
                    ) : (
                      <Badge variant="secondary">Brouillon</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <ContentViewsCell contentType="instagram" contentId={r.id} title={r.title} />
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
        <InstagramForm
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
            <AlertDialogTitle>Supprimer ce post ?</AlertDialogTitle>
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

function InstagramForm({
  initial,
  outlets,
  onClose,
  onSaved,
}: {
  initial: InstagramPost | null;
  outlets: MediaOutlet[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          title: initial.title,
          excerpt: initial.excerpt ?? "",
          reel_url: initial.reel_url,
          outlet: initial.outlet ?? "",
          date: initial.date ?? "",
          is_published: initial.is_published,
        }
      : { ...emptyInstagram },
  );
  const [saving, setSaving] = useState(false);
  const [embedRaw, setEmbedRaw] = useState("");
  const [embedError, setEmbedError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.reel_url) {
      setEmbedError("Colle le code d’intégration Instagram pour extraire l’URL du post.");
      toast.error("Code d’intégration Instagram manquant ou invalide.");
      return;
    }
    if (!form.date) {
      toast.error("La date de publication est obligatoire.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      excerpt: form.excerpt.trim() || null,
      reel_url: form.reel_url.trim(),
      outlet: form.outlet.trim() || null,
      date: form.date,
      is_published: form.is_published,
    };
    const req = initial
      ? supabase.from("instagram_posts").update(payload).eq("id", initial.id)
      : supabase.from("instagram_posts").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Post modifié" : "Post créé");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier le post" : "Nouveau post Instagram"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="i-title">
              Titre
              <Req />
            </Label>
            <Input
              id="i-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="i-excerpt">Extrait</Label>
            <Textarea
              id="i-excerpt"
              rows={3}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="i-embed">
              Code d’intégration Instagram
              <Req />
            </Label>
            <Textarea
              id="i-embed"
              rows={4}
              className="font-mono text-xs"
              value={embedRaw}
              onChange={(e) => {
                const v = e.target.value;
                setEmbedRaw(v);
                if (!v.trim()) {
                  setEmbedError(null);
                  return;
                }
                const url = parseInstagramEmbed(v);
                if (url) {
                  setEmbedError(null);
                  setForm((f) => ({ ...f, reel_url: url }));
                } else {
                  setEmbedError(
                    "Code d’intégration invalide : attribut data-instgrm-permalink introuvable.",
                  );
                }
              }}
              placeholder='<blockquote class="instagram-media" data-instgrm-permalink="https://www.instagram.com/reel/…">…</blockquote><script async src="//www.instagram.com/embed.js"></script>'
            />
            {embedError && <p className="text-xs text-destructive">{embedError}</p>}
            {form.reel_url && (
              <p className="text-xs text-muted-foreground break-all">
                URL enregistrée : {form.reel_url}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Média</Label>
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
              <Label htmlFor="i-date">
                Date de publication
                <Req />
              </Label>
              <Input
                id="i-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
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
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Podcast ---------------- */

type PodcastEpisode = {
  id: string;
  episode_label: string;
  title: string;
  excerpt: string | null;
  apple_url: string | null;
  spotify_url: string | null;
  duration: string | null;
  outlet: string | null;
  date: string | null;
  display_order: number | null;
  is_published: boolean;
  favorite: boolean;
  created_at: string;
  updated_at: string;
};

const emptyPodcast = {
  episode_label: "",
  title: "",
  excerpt: "",
  apple_url: "",
  spotify_url: "",
  duration: "",
  outlet: "",
  date: "",
  favorite: false,
  is_published: false,
};


