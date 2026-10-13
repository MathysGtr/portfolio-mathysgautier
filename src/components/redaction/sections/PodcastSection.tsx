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

export function PodcastSection() {
  const [rows, setRows] = useState<PodcastEpisode[] | null>(null);
  const [outlets, setOutlets] = useState<MediaOutlet[]>([]);
  const [editing, setEditing] = useState<PodcastEpisode | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function loadOutlets() {
    const { data, error } = await supabase
      .from("media_outlets")
      .select("*")
      .contains("content_type", ["podcast"]);
    if (error) {
      toast.error("Erreur médias : " + error.message);
      return;
    }
    setOutlets(data as MediaOutlet[]);
  }

  async function load() {
    const { data, error } = await supabase
      .from("podcast_episodes")
      .select("*")
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as PodcastEpisode[]);
  }

  useEffect(() => {
    load();
    loadOutlets();
  }, []);

  const outletTitle = (slug: string | null) =>
    (slug && outlets.find((o) => o.slug === slug)?.title) || slug || "—";

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("podcast_episodes").delete().eq("id", deleteId);
    if (error) {
      toast.error("Suppression échouée : " + error.message);
    } else {
      toast.success("Épisode supprimé");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Podcast{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter un épisode
        </Button>
      </div>

      <div className="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Épisode</TableHead>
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
                <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                  Chargement…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                  Aucun épisode pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm text-muted-foreground">{r.episode_label}</TableCell>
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
                    <ContentViewsCell contentType="podcast" contentId={r.id} title={r.title} />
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
        <PodcastForm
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
            <AlertDialogTitle>Supprimer cet épisode ?</AlertDialogTitle>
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

function PodcastForm({
  initial,
  outlets,
  onClose,
  onSaved,
}: {
  initial: PodcastEpisode | null;
  outlets: MediaOutlet[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          episode_label: initial.episode_label,
          title: initial.title,
          excerpt: initial.excerpt ?? "",
          apple_url: initial.apple_url ?? "",
          spotify_url: initial.spotify_url ?? "",
          duration: initial.duration ?? "",
          outlet: initial.outlet ?? "",
          date: initial.date ?? "",
          favorite: initial.favorite,
          is_published: initial.is_published,
        }
      : { ...emptyPodcast },
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.date) {
      toast.error("La date de publication est obligatoire.");
      return;
    }
    setSaving(true);
    const payload = {
      episode_label: form.episode_label.trim(),
      title: form.title.trim(),
      excerpt: form.excerpt.trim() || null,
      apple_url: form.apple_url.trim() || null,
      spotify_url: form.spotify_url.trim() || null,
      duration: form.duration.trim() || null,
      outlet: form.outlet.trim() || null,
      date: form.date,
      favorite: form.favorite,
      is_published: form.is_published,
    };
    const req = initial
      ? supabase.from("podcast_episodes").update(payload).eq("id", initial.id)
      : supabase.from("podcast_episodes").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Épisode modifié" : "Épisode créé");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier l'épisode" : "Nouvel épisode"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="p-label">
                Numéro d'épisode
                <Req />
              </Label>
              <Input
                id="p-label"
                required
                placeholder="S3 · E1"
                value={form.episode_label}
                onChange={(e) => setForm({ ...form, episode_label: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-duration">Durée</Label>
              <Input
                id="p-duration"
                placeholder="27:02"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-title">
              Titre
              <Req />
            </Label>
            <Input
              id="p-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-excerpt">Extrait</Label>
            <Textarea
              id="p-excerpt"
              rows={4}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-apple">Lien Apple Podcasts</Label>
            <Input
              id="p-apple"
              type="url"
              value={form.apple_url}
              onChange={(e) => setForm({ ...form, apple_url: e.target.value })}
              placeholder="https://podcasts.apple.com/…"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-spotify">Lien Spotify</Label>
            <Input
              id="p-spotify"
              type="url"
              value={form.spotify_url}
              onChange={(e) => setForm({ ...form, spotify_url: e.target.value })}
              placeholder="https://open.spotify.com/…"
            />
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
              <Label htmlFor="p-date">
                Date de publication
                <Req />
              </Label>
              <Input
                id="p-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-3">
              <Switch
                checked={form.favorite}
                onCheckedChange={(v) => setForm({ ...form, favorite: v })}
              />
              <span className="text-sm">Coup de cœur</span>
            </label>
            <label className="flex items-center gap-3">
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

/* ---------------- Projets ---------------- */

type Projet = {
  id: string;
  title: string;
  theme: string | null;
  description: string | null;
  visualization_type: "instagram" | "datawrapper";
  instagram_url: string | null;
  chart: { url?: string; title?: string; aria_label?: string; height?: number } | null;
  display_order: number | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

const emptyProjet = {
  title: "",
  theme: "",
  description: "",
  visualization_type: "instagram" as "instagram" | "datawrapper",
  instagram_url: "",
  chart_url: "",
  chart_title: "",
  chart_aria_label: "",
  chart_height: "" as string | number,
  chart_embed: "",
  chart_error: null as string | null,
  is_published: false,
};


