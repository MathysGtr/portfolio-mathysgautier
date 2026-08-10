import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { GripVertical } from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import { RichBulletEditor } from "@/components/RichBulletEditor";
import { parseFactValues, serializeFactValues, factValuesToPlainText } from "@/lib/fact-values";

function Req() {
  return (
    <span className="text-destructive ml-0.5" aria-hidden="true">
      *
    </span>
  );
}

export type ParcoursEntry = {
  id: string;
  category: string;
  period: string;
  duration: string | null;
  role: string;
  place: string;
  type: string | null;
  city: string | null;
  logo_url: string | null;
  logo_alt: string | null;
  bullets: unknown;
  href: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type ParcoursFact = {
  id: string;
  category: string;
  label: string;
  value: string;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

const ENTRY_CATEGORIES = [
  { value: "journalisme", label: "Expériences journalistiques" },
  { value: "autres", label: "Autres expériences" },
  { value: "engagements", label: "Engagements bénévoles dans les médias" },
  { value: "formations", label: "Formations" },
];

const FACT_CATEGORIES = [
  { value: "competences", label: "Compétences" },
  { value: "langues", label: "Langues" },
];

function toBullets(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((b): b is string => typeof b === "string") : [];
}

/* ---------------- Parcours (tab root) ---------------- */

export function ParcoursSection() {
  return (
    <div className="space-y-12">
      <CategoriesManager />
      <EntriesManager />
      <FactsManager />
    </div>
  );
}

/* ---------------- Expériences ---------------- */

function SortableRow({
  entry,
  onEdit,
  onDelete,
}: {
  entry: ParcoursEntry;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: entry.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 border-b px-3 py-2 last:border-b-0 ${
        isDragging ? "bg-muted" : ""
      }`}
    >
      <button
        type="button"
        className="cursor-grab text-muted-foreground active:cursor-grabbing"
        aria-label="Réordonner"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{entry.role}</p>
        <p className="truncate text-xs text-muted-foreground">
          {entry.place}
          {entry.city ? ` — ${entry.city}` : ""} · {entry.period}
        </p>
      </div>
      {entry.is_published ? (
        <Badge>Publié</Badge>
      ) : (
        <Badge variant="secondary">Brouillon</Badge>
      )}
      <Button size="sm" variant="outline" onClick={onEdit}>
        Modifier
      </Button>
      <Button size="sm" variant="destructive" onClick={onDelete}>
        Supprimer
      </Button>
    </div>
  );
}

function EntriesManager() {
  const [rows, setRows] = useState<ParcoursEntry[] | null>(null);
  const [editing, setEditing] = useState<ParcoursEntry | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  async function load() {
    const { data, error } = await supabase
      .from("parcours_entries")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as ParcoursEntry[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("parcours_entries").delete().eq("id", deleteId);
    if (error) toast.error("Suppression échouée : " + error.message);
    else {
      toast.success("Entrée supprimée");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  async function handleDragEnd(event: DragEndEvent, category: string) {
    const { active, over } = event;
    if (!over || active.id === over.id || !rows) return;
    const group = rows.filter((r) => r.category === category);
    const oldIndex = group.findIndex((r) => r.id === active.id);
    const newIndex = group.findIndex((r) => r.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(group, oldIndex, newIndex).map((r, i) => ({
      ...r,
      display_order: i + 1,
    }));
    setRows((prev) =>
      (prev ?? []).map((r) => reordered.find((x) => x.id === r.id) ?? r),
    );
    const results = await Promise.all(
      reordered.map((r) =>
        supabase
          .from("parcours_entries")
          .update({ display_order: r.display_order })
          .eq("id", r.id),
      ),
    );
    const failed = results.find((res) => res.error);
    if (failed?.error) {
      toast.error("Réordonnancement échoué : " + failed.error.message);
      load();
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Expériences{" "}
          {rows ? <span className="text-sm text-muted-foreground">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter une expérience
        </Button>
      </div>

      {rows === null ? (
        <p className="mt-4 text-sm text-muted-foreground">Chargement…</p>
      ) : (
        <div className="mt-4 space-y-6">
          {ENTRY_CATEGORIES.map((cat) => {
            const group = rows
              .filter((r) => r.category === cat.value)
              .sort((a, b) => a.display_order - b.display_order);
            return (
              <div key={cat.value}>
                <h3 className="mb-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  {cat.label}
                </h3>
                <div className="rounded-md border">
                  {group.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                      Aucune entrée.
                    </p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(e) => handleDragEnd(e, cat.value)}
                    >
                      <SortableContext
                        items={group.map((r) => r.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {group.map((r) => (
                          <SortableRow
                            key={r.id}
                            entry={r}
                            onEdit={() => setEditing(r)}
                            onDelete={() => setDeleteId(r.id)}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(creating || editing) && (
        <EntryForm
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
            <AlertDialogTitle>Supprimer cette entrée ?</AlertDialogTitle>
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

function EntryForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: ParcoursEntry | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => ({
    category: initial?.category ?? "journalisme",
    period: initial?.period ?? "",
    duration: initial?.duration ?? "",
    role: initial?.role ?? "",
    place: initial?.place ?? "",
    type: initial?.type ?? "",
    city: initial?.city ?? "",
    logo_url: initial?.logo_url ?? "",
    logo_alt: initial?.logo_alt ?? "",
    href: initial?.href ?? "",
    is_published: initial?.is_published ?? false,
  }));
  const [bullets, setBullets] = useState<string[]>(() => toBullets(initial?.bullets));
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      category: form.category,
      period: form.period.trim(),
      duration: form.duration.trim() || null,
      role: form.role.trim(),
      place: form.place.trim(),
      type: form.type.trim() || null,
      city: form.city.trim() || null,
      logo_url: form.logo_url.trim() || null,
      logo_alt: form.logo_alt.trim() || null,
      href: form.href.trim() || null,
      bullets: bullets.map((b) => b.trim()).filter(Boolean),
      is_published: form.is_published,
    };
    const req = initial
      ? supabase.from("parcours_entries").update(payload).eq("id", initial.id)
      : supabase.from("parcours_entries").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Entrée modifiée" : "Entrée créée");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initial ? "Modifier l’expérience" : "Nouvelle expérience"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                Catégorie
                <Req />
              </Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm({ ...form, category: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENTRY_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-period">
                Période
                <Req />
              </Label>
              <Input
                id="p-period"
                required
                value={form.period}
                onChange={(e) => setForm({ ...form, period: e.target.value })}
                placeholder="Mai 2026 — Juillet 2026"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="p-duration">Durée</Label>
              <Input
                id="p-duration"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="3 mois"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-type">Type</Label>
              <Input
                id="p-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                placeholder="stage, job étudiant…"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="p-role">
              Rôle
              <Req />
            </Label>
            <Input
              id="p-role"
              required
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="p-place">
                Structure
                <Req />
              </Label>
              <Input
                id="p-place"
                required
                value={form.place}
                onChange={(e) => setForm({ ...form, place: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-city">Ville</Label>
              <Input
                id="p-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="p-logo">Logo (URL)</Label>
              <Input
                id="p-logo"
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-logo-alt">Logo (texte alternatif)</Label>
              <Input
                id="p-logo-alt"
                value={form.logo_alt}
                onChange={(e) => setForm({ ...form, logo_alt: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="p-href">Lien</Label>
            <Input
              id="p-href"
              value={form.href}
              onChange={(e) => setForm({ ...form, href: e.target.value })}
              placeholder="/portfolio#section-parisien"
            />
          </div>

          <div className="space-y-3">
            <Label>Points à puces</Label>
            {bullets.map((b, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="flex-1">
                  <RichBulletEditor
                    value={b}
                    onChange={(html) =>
                      setBullets((prev) => prev.map((v, j) => (j === i ? html : v)))
                    }
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setBullets((prev) => prev.filter((_, j) => j !== i))}
                >
                  Retirer
                </Button>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setBullets((prev) => [...prev, ""])}
            >
              Ajouter un point
            </Button>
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

/* ---------------- Compétences & langues ---------------- */

function SortableFactRow({
  fact,
  onEdit,
  onDelete,
}: {
  fact: ParcoursFact;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: fact.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 border-b px-3 py-2 last:border-b-0 ${
        isDragging ? "bg-muted" : ""
      }`}
    >
      <button
        type="button"
        className="cursor-grab text-muted-foreground active:cursor-grabbing"
        aria-label="Réordonner"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{fact.label}</p>
        <p className="truncate text-xs text-muted-foreground">{factValuesToPlainText(fact.value)}</p>
      </div>
      {fact.is_published ? <Badge>Publié</Badge> : <Badge variant="secondary">Brouillon</Badge>}
      <Button size="sm" variant="outline" onClick={onEdit}>
        Modifier
      </Button>
      <Button size="sm" variant="destructive" onClick={onDelete}>
        Supprimer
      </Button>
    </div>
  );
}

function FactsManager() {
  const [rows, setRows] = useState<ParcoursFact[] | null>(null);
  const [editing, setEditing] = useState<ParcoursFact | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  async function load() {
    const { data, error } = await supabase
      .from("parcours_facts")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as ParcoursFact[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("parcours_facts").delete().eq("id", deleteId);
    if (error) toast.error("Suppression échouée : " + error.message);
    else {
      toast.success("Entrée supprimée");
      setRows((prev) => prev?.filter((r) => r.id !== deleteId) ?? null);
    }
    setDeleteId(null);
  }

  async function handleDragEnd(event: DragEndEvent, category: string) {
    const { active, over } = event;
    if (!over || active.id === over.id || !rows) return;
    const group = rows
      .filter((r) => r.category === category)
      .sort((a, b) => a.display_order - b.display_order);
    const oldIndex = group.findIndex((r) => r.id === active.id);
    const newIndex = group.findIndex((r) => r.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(group, oldIndex, newIndex).map((r, i) => ({
      ...r,
      display_order: i + 1,
    }));
    setRows((prev) => (prev ?? []).map((r) => reordered.find((x) => x.id === r.id) ?? r));
    const results = await Promise.all(
      reordered.map((r) =>
        supabase
          .from("parcours_facts")
          .update({ display_order: r.display_order })
          .eq("id", r.id),
      ),
    );
    const failed = results.find((res) => res.error);
    if (failed?.error) {
      toast.error("Réordonnancement échoué : " + failed.error.message);
      load();
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          Compétences &amp; langues{" "}
          {rows ? <span className="text-sm text-muted-foreground">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter
        </Button>
      </div>

      {rows === null ? (
        <p className="mt-4 text-sm text-muted-foreground">Chargement…</p>
      ) : (
        <div className="mt-4 space-y-6">
          {FACT_CATEGORIES.map((cat) => {
            const group = rows
              .filter((r) => r.category === cat.value)
              .sort((a, b) => a.display_order - b.display_order);
            return (
              <div key={cat.value}>
                <h3 className="mb-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  {cat.label}
                </h3>
                <div className="rounded-md border">
                  {group.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                      Aucune entrée.
                    </p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(e) => handleDragEnd(e, cat.value)}
                    >
                      <SortableContext
                        items={group.map((r) => r.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {group.map((r) => (
                          <SortableFactRow
                            key={r.id}
                            fact={r}
                            onEdit={() => setEditing(r)}
                            onDelete={() => setDeleteId(r.id)}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(creating || editing) && (
        <FactForm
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
            <AlertDialogTitle>Supprimer cette entrée ?</AlertDialogTitle>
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

/* ---------------- Ordre des catégories ---------------- */

export type ParcoursCategory = {
  id: string;
  slug: string;
  label: string;
  display_order: number;
};

function SortableCategoryRow({ category }: { category: ParcoursCategory }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: category.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 border-b px-3 py-2 last:border-b-0 ${
        isDragging ? "bg-muted" : ""
      }`}
    >
      <button
        type="button"
        className="cursor-grab text-muted-foreground active:cursor-grabbing"
        aria-label="Réordonner"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <p className="min-w-0 flex-1 truncate text-sm font-medium">{category.label}</p>
    </div>
  );
}

function CategoriesManager() {
  const [rows, setRows] = useState<ParcoursCategory[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  async function load() {
    const { data, error } = await supabase
      .from("parcours_categories")
      .select("id,slug,label,display_order")
      .order("display_order", { ascending: true });
    if (error) {
      toast.error("Erreur de chargement : " + error.message);
      return;
    }
    setRows(data as ParcoursCategory[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || !rows) return;
    const oldIndex = rows.findIndex((r) => r.id === active.id);
    const newIndex = rows.findIndex((r) => r.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(rows, oldIndex, newIndex).map((r, i) => ({
      ...r,
      display_order: i + 1,
    }));
    setRows(reordered);
    const results = await Promise.all(
      reordered.map((r) =>
        supabase
          .from("parcours_categories")
          .update({ display_order: r.display_order })
          .eq("id", r.id),
      ),
    );
    const failed = results.find((res) => res.error);
    if (failed?.error) {
      toast.error("Réordonnancement échoué : " + failed.error.message);
      load();
    }
  }

  return (
    <div>
      <h2 className="text-lg font-medium">Ordre des catégories</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Glissez pour définir l’ordre des grandes sections sur la page Parcours.
      </p>
      {rows === null ? (
        <p className="mt-4 text-sm text-muted-foreground">Chargement…</p>
      ) : (
        <div className="mt-4 rounded-md border">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={rows.map((r) => r.id)}
              strategy={verticalListSortingStrategy}
            >
              {rows.map((r) => (
                <SortableCategoryRow key={r.id} category={r} />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
}


function FactForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: ParcoursFact | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => ({
    category: initial?.category ?? "competences",
    label: initial?.label ?? "",
    is_published: initial?.is_published ?? false,
  }));
  const [values, setValues] = useState<string[]>(() => {
    const parsed = parseFactValues(initial?.value);
    return parsed.length > 0 ? parsed : [""];
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = values.map((v) => v.trim()).filter(Boolean);
    if (cleaned.length === 0) {
      toast.error("Veuillez saisir au moins une valeur.");
      return;
    }
    setSaving(true);
    const payload = {
      category: form.category,
      label: form.label.trim(),
      value: serializeFactValues(cleaned),
      is_published: form.is_published,
    };

    const req = initial
      ? supabase.from("parcours_facts").update(payload).eq("id", initial.id)
      : supabase.from("parcours_facts").insert(payload);
    const { error } = await req;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement échoué : " + error.message);
      return;
    }
    toast.success(initial ? "Entrée modifiée" : "Entrée créée");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Modifier l’entrée" : "Nouvelle entrée"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>
              Catégorie
              <Req />
            </Label>
            <Select
              value={form.category}
              onValueChange={(v) => setForm({ ...form, category: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FACT_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="f-label">
              Intitulé
              <Req />
            </Label>
            <Input
              id="f-label"
              required
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
            />
          </div>
          <div className="space-y-3">
            <Label>
              Valeur
              <Req />
            </Label>
            {values.map((v, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="flex-1">
                  <RichBulletEditor
                    value={v}
                    onChange={(html) =>
                      setValues((prev) => prev.map((x, j) => (j === i ? html : x)))
                    }
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={values.length === 1}
                  onClick={() => setValues((prev) => prev.filter((_, j) => j !== i))}
                >
                  Retirer
                </Button>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setValues((prev) => [...prev, ""])}
            >
              Ajouter un élément
            </Button>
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
