import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { projectEditorPayload } from "@/lib/editor-project";
import type { Json } from "@/integrations/supabase/types";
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
import { toast } from "sonner";
import { ACCEPTED_UPLOAD_ACCEPT, MEDIA_PROXY_PREFIX, uploadArticleMedia, validateImageFile } from "@/lib/article-image";
import { useMediaUrl } from "@/hooks/use-media-url";
import { Req, normalizeDatawrapperUrl, normalizeSiteUrl, parseDatawrapperEmbed, type Chart, type Dataviz } from "./shared";

type ProjectTable = "dataviz_projects" | "projets";

export function DatavizSection({ table = "dataviz_projects" }: { table?: ProjectTable }) {
  const [rows, setRows] = useState<Dataviz[] | null>(null);
  const [editing, setEditing] = useState<Dataviz | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as Dataviz[]);
  }

  useEffect(() => {
    load();
  }, [table]);

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from(table).delete().eq("id", deleteId);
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
          {table === "projets" ? "Projets" : "Dataviz"}{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          {table === "projets" ? "Ajouter un projet" : "Ajouter une dataviz"}
        </Button>
      </div>

      <div className="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows === null ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">
                  Chargement…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">
                  Aucun projet pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell>
                    {r.is_published ? (
                      <Badge>Publié</Badge>
                    ) : (
                      <Badge variant="secondary">Brouillon</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {r.date_label ?? "—"}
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
        <DatavizForm
          table={table}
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

type ChartRow = Chart & { kind: "chart" | "site" | "media"; embed: string; error: string | null; uploading?: boolean };

function chartToRow(c: Partial<Chart>): ChartRow {
  return {
    kind: c.kind === "site" || c.kind === "media" ? c.kind : "chart",
    mediaType: c.mediaType,
    url: c.url ?? "",
    title: c.title ?? "",
    ariaLabel: c.ariaLabel,
    height: c.height,
    caption: c.caption ?? "",
    embed: "",
    error: null,
  };
}

function DatavizForm({
  table,
  initial,
  onClose,
  onSaved,
}: {
  table: ProjectTable;
  initial: Dataviz | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => {
    const initialCharts: Chart[] = initial && Array.isArray(initial.charts)
      ? (initial.charts as Chart[])
      : [];
    return {
      title: initial?.title ?? "",
      publication_type: initial?.publication_type ?? "",
      date_label: initial?.date_label ?? "",
      description: initial?.description ?? "",
      tools: (initial?.tools ?? []).join(", "),
      display_order: initial?.display_order?.toString() ?? "",
      is_published: initial?.is_published ?? false,
      charts: initialCharts.map(chartToRow),
    };
  });
  const [saving, setSaving] = useState(false);

  function updateChart(idx: number, patch: Partial<ChartRow>) {
    setForm((f) => ({
      ...f,
      charts: f.charts.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  }
  function addChart() {
    setForm((f) => ({ ...f, charts: [...f.charts, chartToRow({})] }));
  }
  function removeChart(idx: number) {
    setForm((f) => ({ ...f, charts: f.charts.filter((_, i) => i !== idx) }));
  }

  function handleEmbedBlur(idx: number) {
    const chart = form.charts[idx];
    if (!chart || !chart.embed.trim()) return;
    const parsed = parseDatawrapperEmbed(chart.embed);
    if (!parsed) {
      updateChart(idx, {
        error: "Iframe Datawrapper introuvable dans le code collé.",
      });
      return;
    }
    updateChart(idx, {
      url: parsed.url,
      title: parsed.title,
      ariaLabel: parsed.ariaLabel,
      height: parsed.height,
      error: null,
    });
  }

  async function handleMediaFile(idx: number, file: File | undefined) {
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      updateChart(idx, { error: invalid });
      return;
    }
    updateChart(idx, { uploading: true, error: null });
    try {
      const up = await uploadArticleMedia(file);
      updateChart(idx, { url: up.url, mediaType: up.mediaType, uploading: false });
    } catch (err) {
      updateChart(idx, {
        uploading: false,
        error: err instanceof Error ? err.message : "Envoi impossible.",
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.charts.some((c) => c.uploading)) {
      toast.error("Attendez la fin de l'envoi des médias.");
      return;
    }
    const charts: Chart[] = [];
    for (const c of form.charts) {
      if (c.kind === "media") {
        if (!c.url.startsWith(MEDIA_PROXY_PREFIX)) {
          toast.error("Chaque photo ou vidéo doit être envoyée avant l'enregistrement.");
          return;
        }
        charts.push({
          kind: "media",
          mediaType: c.mediaType === "video" ? "video" : "image",
          url: c.url,
          title: c.title,
          caption: c.caption?.trim() || undefined,
        });
        continue;
      }
      if (!c.url) {
        toast.error(
          c.kind === "site"
            ? "Chaque site doit contenir une adresse valide."
            : "Chaque graphique doit contenir un code d'intégration Datawrapper valide.",
        );
        return;
      }
      const safeUrl =
        c.kind === "site" ? normalizeSiteUrl(c.url) : normalizeDatawrapperUrl(c.url);
      if (!safeUrl) {
        toast.error(
          c.kind === "site"
            ? "L'adresse du site doit être une URL https valide."
            : "L'URL du graphique doit commencer par https://datawrapper.dwcdn.net/",
        );
        return;
      }
      charts.push({
        kind: c.kind,
        url: safeUrl,
        title: c.title,
        ariaLabel: c.ariaLabel,
        height: c.height,
        caption: c.caption?.trim() || undefined,
      });
    }
    setSaving(true);
    const values = projectEditorPayload(form, charts);
    const payload = { ...values, charts: values.charts as unknown as NonNullable<Json> };
    const req = initial
      ? supabase.from(table).update(payload).eq("id", initial.id)
      : supabase.from(table).insert(payload);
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
          <DialogTitle>{initial ? "Modifier le projet" : table === "projets" ? "Nouveau projet" : "Nouveau projet dataviz"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="d-title">
              Titre
              <Req />
            </Label>
            <Input
              id="d-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="d-pubtype">Type de publication</Label>
            <Input
              id="d-pubtype"
              value={form.publication_type}
              onChange={(e) => setForm({ ...form, publication_type: e.target.value })}
              placeholder="Ex. Projet académique, Stage, Datavisualisation indépendante"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="d-date">Date</Label>
              <Input
                id="d-date"
                value={form.date_label}
                onChange={(e) => setForm({ ...form, date_label: e.target.value })}
                placeholder="Ex. Mars 2025"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="d-order">Ordre d'affichage</Label>
              <Input
                id="d-order"
                type="number"
                value={form.display_order}
                onChange={(e) => setForm({ ...form, display_order: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="d-desc">Description</Label>
            <Textarea
              id="d-desc"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="d-tools">Outils (séparés par des virgules)</Label>
            <Input
              id="d-tools"
              value={form.tools}
              onChange={(e) => setForm({ ...form, tools: e.target.value })}
              placeholder="Datawrapper, QGIS, Flourish"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Pièces jointes</Label>
              <Button type="button" size="sm" variant="outline" onClick={addChart}>
                Ajouter une pièce jointe
              </Button>
            </div>
            {form.charts.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Aucune pièce jointe. Ajoutez un graphique Datawrapper ou un site web (affiché en
                aperçu réactif).
              </p>
            )}
            {form.charts.map((chart, idx) => (
              <div key={idx} className="rounded-md border p-3 space-y-3 bg-muted/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Pièce jointe #{idx + 1}
                  </span>
                  <Button type="button" size="sm" variant="ghost" onClick={() => removeChart(idx)}>
                    Retirer
                  </Button>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Type</Label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { value: "chart", label: "Graphique Datawrapper" },
                        { value: "site", label: "Site web (aperçu réactif)" },
                        { value: "media", label: "Photo ou vidéo" },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.value}
                        type="button"
                        size="sm"
                        variant={chart.kind === opt.value ? "default" : "outline"}
                        onClick={() =>
                          updateChart(idx, {
                            kind: opt.value,
                            embed: "",
                            error: null,
                            ...(opt.value !== chart.kind ? { url: "", mediaType: undefined } : {}),
                          })
                        }
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>
                {chart.kind === "media" ? (
                  <div className="space-y-1">
                    <Label htmlFor={`d-media-${idx}`} className="text-xs">
                      Photo (PNG, JPG, GIF) ou vidéo (MP4, MOV, WebM)
                      <Req />
                    </Label>
                    <Input
                      id={`d-media-${idx}`}
                      type="file"
                      accept={ACCEPTED_UPLOAD_ACCEPT}
                      disabled={chart.uploading}
                      onChange={(e) => handleMediaFile(idx, e.target.files?.[0])}
                    />
                    <p className="text-xs text-muted-foreground">
                      Les photos sont converties en WebP, les vidéos compressées (50 Mo max).
                    </p>
                    {chart.uploading && (
                      <p className="text-xs text-muted-foreground">Compression et envoi…</p>
                    )}
                    {chart.error && <p className="text-xs text-destructive">{chart.error}</p>}
                    {chart.url && !chart.uploading && (
                      <MediaPreview url={chart.url} mediaType={chart.mediaType} />
                    )}
                  </div>
                ) : chart.kind === "site" ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_8rem]">
                    <div className="space-y-1">
                      <Label htmlFor={`d-site-${idx}`} className="text-xs">
                        Adresse du site (https)
                        <Req />
                      </Label>
                      <Input
                        id={`d-site-${idx}`}
                        type="url"
                        value={chart.url}
                        onChange={(e) => updateChart(idx, { url: e.target.value })}
                        placeholder="https://exemple.com/mon-article"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`d-site-h-${idx}`} className="text-xs">
                        Hauteur (px)
                      </Label>
                      <Input
                        id={`d-site-h-${idx}`}
                        type="number"
                        min={200}
                        max={2000}
                        value={chart.height ?? ""}
                        onChange={(e) =>
                          updateChart(idx, {
                            height: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        placeholder="600"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Label htmlFor={`d-embed-${idx}`} className="text-xs">
                      Code d'intégration Datawrapper (iframe + script)
                      <Req />
                    </Label>
                    <Textarea
                      id={`d-embed-${idx}`}
                      rows={4}
                      className="font-mono text-xs"
                      value={chart.embed}
                      onChange={(e) => updateChart(idx, { embed: e.target.value })}
                      onBlur={() => handleEmbedBlur(idx)}
                      placeholder='<iframe title="..." aria-label="..." src="https://datawrapper.dwcdn.net/..." height="400">…</iframe><script>…</script>'
                    />
                    {chart.error && <p className="text-xs text-destructive">{chart.error}</p>}
                    {chart.url && !chart.error && (
                      <p className="text-xs text-muted-foreground break-all">
                        URL : {chart.url}
                        {chart.height ? ` · hauteur ${chart.height}px` : ""}
                      </p>
                    )}
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor={`d-title-${idx}`} className="text-xs">
                    Titre
                  </Label>
                  <Input
                    id={`d-title-${idx}`}
                    value={chart.title}
                    onChange={(e) => updateChart(idx, { title: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`d-caption-${idx}`} className="text-xs">
                    Légende (affichée sous la pièce jointe)
                  </Label>
                  <Textarea
                    id={`d-caption-${idx}`}
                    rows={2}
                    value={chart.caption ?? ""}
                    onChange={(e) => updateChart(idx, { caption: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2">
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


function MediaPreview({ url, mediaType }: { url: string; mediaType?: "image" | "video" }) {
  const src = useMediaUrl(url);
  if (!src) return null;
  return mediaType === "video" ? (
    <video src={src} controls muted playsInline className="mt-2 max-h-48 rounded-md" />
  ) : (
    <img src={src} alt="" className="mt-2 max-h-48 rounded-md object-contain" />
  );
}
