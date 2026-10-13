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

const CONTENT_TYPES: { value: string; label: string }[] = [
  { value: "articles", label: "Articles" },
  { value: "instagram", label: "Instagram" },
  { value: "podcast", label: "Podcast" },
];

const emptyOutlet = {
  slug: "",
  eyebrow: "",
  title: "",
  place: "",
  period: "",
  content_type: ["articles"] as string[],
  is_published: true,
};

/* ---------------- Médias (onglet) ---------------- */

export function MediasSection() {
  const [outlets, setOutlets] = useState<MediaOutlet[]>([]);

  async function load() {
    const { data, error } = await supabase.from("media_outlets").select("*");
    if (error) {
      toast.error("Erreur médias : " + error.message);
      return;
    }
    setOutlets(data as MediaOutlet[]);
  }

  useEffect(() => {
    load();
  }, []);

  return <MediaOutletsManager outlets={outlets} onChanged={load} />;
}

function MediaOutletsManager({
  outlets,
  onChanged,
}: {
  outlets: MediaOutlet[];
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState<MediaOutlet | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-base font-medium">
          Médias <span className="text-muted-foreground text-sm">({outlets.length})</span>
        </h3>
        <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
          Ajouter un média
        </Button>
      </div>
      <div className="mt-3 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Eyebrow</TableHead>
              <TableHead>Formats</TableHead>
              <TableHead>Période</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {outlets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-6">
                  Aucun média.
                </TableCell>
              </TableRow>
            ) : (
              outlets.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{o.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{o.slug}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{o.eyebrow}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {(o.content_type ?? [])
                      .map((t) => CONTENT_TYPES.find((c) => c.value === t)?.label ?? t)
                      .join(", ")}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{o.period}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditing(o)}>
                      Modifier
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {(creating || editing) && (
        <MediaOutletForm
          initial={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            setCreating(false);
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </div>
  );
}

function MediaOutletForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: MediaOutlet | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          slug: initial.slug,
          eyebrow: initial.eyebrow,
          title: initial.title,
          place: initial.place ?? "",
          period: initial.period,
          content_type: (initial.content_type ?? []) as string[],
          is_published: initial.is_published,
        }
      : emptyOutlet,
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!form.slug.trim() || !form.title.trim()) {
      toast.error("Slug et titre sont requis");
      return;
    }
    if (form.content_type.length === 0) {
      toast.error("Sélectionnez au moins un format de contenu");
      return;
    }
    setSaving(true);
    const payload = {
      slug: form.slug.trim(),
      eyebrow: form.eyebrow,
      title: form.title,
      place: form.place.trim() || null,
      period: form.period,
      content_type: form.content_type,
      is_published: form.is_published,
    };
    const { error } = initial
      ? await supabase.from("media_outlets").update(payload).eq("id", initial.id)
      : await supabase.from("media_outlets").insert(payload);
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Média mis à jour" : "Média créé");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier le média" : "Nouveau média"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="m-slug">Slug</Label>
              <Input
                id="m-slug"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="parisien"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="m-title">Titre</Label>
            <Input
              id="m-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="m-eyebrow">Eyebrow</Label>
            <Input
              id="m-eyebrow"
              value={form.eyebrow}
              onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
              placeholder="01 — Stage datajournalisme"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="m-place">Lieu (optionnel)</Label>
            <Input
              id="m-place"
              value={form.place}
              onChange={(e) => setForm({ ...form, place: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="m-period">Période</Label>
            <Input
              id="m-period"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              placeholder="MAI 2026 — JUILLET 2026"
            />
          </div>
          <div className="space-y-2">
            <Label>
              Formats de contenu
              <Req />
            </Label>
            <div className="flex flex-wrap gap-4">
              {CONTENT_TYPES.map((c) => {
                const checked = form.content_type.includes(c.value);
                return (
                  <label key={c.value} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[var(--ocean)]"
                      checked={checked}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          content_type: e.target.checked
                            ? [...form.content_type, c.value]
                            : form.content_type.filter((t) => t !== c.value),
                        })
                      }
                    />
                    {c.label}
                  </label>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2">
            <Switch
              checked={form.is_published}
              onCheckedChange={(v) => setForm({ ...form, is_published: v })}
            />
            <span className="text-sm">Publié</span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enregistrer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


