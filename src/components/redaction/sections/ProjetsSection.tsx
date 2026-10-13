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




export function ProjetsSection() {
  const [rows, setRows] = useState<Projet[] | null>(null);
  const [editing, setEditing] = useState<Projet | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    const { data, error } = await supabase
      .from("projets")
      .select("*")
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as unknown as Projet[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("projets").delete().eq("id", deleteId);
    if (error) {
      toast.error("Suppression échouée : " + error.message);
    } else {
      toast.success("Projet supprimé");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Projets{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter un projet
        </Button>
      </div>

      <div className="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Créé le</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows === null ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                  Chargement…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                  Aucun projet pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground capitalize">
                    {r.visualization_type}
                  </TableCell>
                  <TableCell>
                    {r.is_published ? (
                      <Badge>Publié</Badge>
                    ) : (
                      <Badge variant="secondary">Brouillon</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("fr-FR")}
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
        <ProjetForm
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
            <AlertDialogTitle>Supprimer ce projet ?</AlertDialogTitle>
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

function ProjetForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Projet | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => {
    if (!initial) return { ...emptyProjet };
    const c = initial.chart ?? {};
    return {
      title: initial.title,
      theme: initial.theme ?? "",
      description: initial.description ?? "",
      visualization_type: initial.visualization_type,
      instagram_url: initial.instagram_url ?? "",
      chart_url: c.url ?? "",
      chart_title: c.title ?? "",
      chart_aria_label: c.aria_label ?? "",
      chart_height: c.height ?? "",
      chart_embed: "",
      chart_error: null as string | null,
      is_published: initial.is_published,
    };
  });
  const [saving, setSaving] = useState(false);
  const [instaRaw, setInstaRaw] = useState("");
  const [instaError, setInstaError] = useState<string | null>(null);

  function handleEmbedBlur() {
    if (!form.chart_embed.trim()) return;
    const parsed = parseDatawrapperEmbed(form.chart_embed);
    if (!parsed) {
      setForm((f) => ({ ...f, chart_error: "Iframe Datawrapper introuvable dans le code collé." }));
      return;
    }
    setForm((f) => ({
      ...f,
      chart_url: parsed.url,
      chart_title: parsed.title,
      chart_aria_label: parsed.ariaLabel ?? "",
      chart_height: parsed.height ?? "",
      chart_error: null,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const isInsta = form.visualization_type === "instagram";
    if (isInsta && !form.instagram_url.trim()) {
      toast.error("Collez un code d’intégration Instagram valide.");
      return;
    }
    if (!isInsta && !form.chart_url.trim()) {
      toast.error("Collez un code d’intégration Datawrapper valide.");
      return;
    }
    let chart: { url: string; title: string; aria_label?: string; height?: number } | null = null;
    if (!isInsta && form.chart_url) {
      const safeUrl = normalizeDatawrapperUrl(form.chart_url);
      if (!safeUrl) {
        toast.error("L'URL du graphique doit commencer par https://datawrapper.dwcdn.net/");
        return;
      }
      chart = {
        url: safeUrl,
        title: form.chart_title,
        aria_label: form.chart_aria_label || undefined,
        height: form.chart_height ? Number(form.chart_height) : undefined,
      };
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      theme: form.theme.trim() || null,
      description: form.description.trim() || null,
      visualization_type: form.visualization_type,
      instagram_url: isInsta ? form.instagram_url.trim() || null : null,
      chart: chart as never,
      is_published: form.is_published,
    };
    const req = initial
      ? supabase.from("projets").update(payload).eq("id", initial.id)
      : supabase.from("projets").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Projet modifié" : "Projet créé");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier le projet" : "Nouveau projet"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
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
            <Label htmlFor="p-theme">Thématique</Label>
            <Input
              id="p-theme"
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea
              id="p-desc"
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-vt">
              Type de visualisation
              <Req />
            </Label>
            <Select
              value={form.visualization_type}
              onValueChange={(v) =>
                setForm({ ...form, visualization_type: v as "instagram" | "datawrapper" })
              }
            >
              <SelectTrigger id="p-vt">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="datawrapper">Datawrapper</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.visualization_type === "instagram" ? (
            <div className="space-y-2">
              <Label htmlFor="p-insta-embed">
                Code d’intégration Instagram
                <Req />
              </Label>
              <Textarea
                id="p-insta-embed"
                rows={4}
                className="font-mono text-xs"
                value={instaRaw}
                onChange={(e) => {
                  const v = e.target.value;
                  setInstaRaw(v);
                  if (!v.trim()) {
                    setInstaError(null);
                    return;
                  }
                  const url = parseInstagramEmbed(v);
                  if (url) {
                    setInstaError(null);
                    setForm((f) => ({ ...f, instagram_url: url }));
                  } else {
                    setInstaError(
                      "Code d’intégration invalide : attribut data-instgrm-permalink introuvable.",
                    );
                  }
                }}
                placeholder='<blockquote class="instagram-media" data-instgrm-permalink="https://www.instagram.com/reel/…">…</blockquote><script async src="//www.instagram.com/embed.js"></script>'
              />
              {instaError && <p className="text-xs text-destructive">{instaError}</p>}
              {form.instagram_url && (
                <p className="text-xs text-muted-foreground break-all">
                  URL enregistrée : {form.instagram_url}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-md border p-3 space-y-3 bg-muted/30">
              <div className="space-y-1">
                <Label htmlFor="p-embed" className="text-xs">
                  Code d'intégration Datawrapper (iframe + script)
                  <Req />
                </Label>
                <Textarea
                  id="p-embed"
                  rows={4}
                  className="font-mono text-xs"
                  value={form.chart_embed}
                  onChange={(e) => setForm({ ...form, chart_embed: e.target.value })}
                  onBlur={handleEmbedBlur}
                  placeholder='<iframe title="..." aria-label="..." src="https://datawrapper.dwcdn.net/..." height="400">…</iframe><script>…</script>'
                />
                {form.chart_error && <p className="text-xs text-destructive">{form.chart_error}</p>}
                {form.chart_url && !form.chart_error && (
                  <p className="text-xs text-muted-foreground break-all">
                    URL : {form.chart_url}
                    {form.chart_height ? ` · hauteur ${form.chart_height}px` : ""}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="p-ctitle" className="text-xs">
                  Titre du graphique
                </Label>
                <Input
                  id="p-ctitle"
                  value={form.chart_title}
                  onChange={(e) => setForm({ ...form, chart_title: e.target.value })}
                />
              </div>
            </div>
          )}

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


