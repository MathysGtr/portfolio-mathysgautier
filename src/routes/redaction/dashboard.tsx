import { createFileRoute, redirect, useNavigate, Link } from "@tanstack/react-router";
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
const ParcoursSection = lazy(() =>
  import("@/components/redaction/ParcoursSection").then((m) => ({ default: m.ParcoursSection })),
);
import { ContentViewsCell } from "@/components/redaction/ContentViews";
import { HighlightsSection } from "@/components/redaction/HighlightsSection";

/** Small red asterisk marking a required field label. */
function Req() {
  return (
    <span className="text-destructive ml-0.5" aria-hidden="true">
      *
    </span>
  );
}

const DATAWRAPPER_URL_PREFIX = "https://datawrapper.dwcdn.net/";

/** Return the URL if it's a well-formed Datawrapper embed URL, otherwise null. */
function normalizeDatawrapperUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(DATAWRAPPER_URL_PREFIX)) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "https:") return null;
    if (u.hostname !== "datawrapper.dwcdn.net") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/redaction/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Rédaction — Tableau de bord" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/redaction" });
    }
    // Double authentification : si un facteur TOTP est enrôlé, la session doit
    // être élevée en aal2 (code à 6 chiffres validé) pour accéder au dashboard.
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      throw redirect({ to: "/redaction" });
    }
    return { user: data.user };
  },

  component: Dashboard,
});

type Article = {
  id: string;
  title: string;
  excerpt: string | null;
  href: string | null;
  date: string | null;
  outlet: string;
  section: string | null;
  access: string;
  favorite: boolean;
  coauthor: string | null;
  is_published: boolean;
  image_url: string | null;
  image_credit: string | null;
  image_alt: string | null;
  media_type: string;
  created_at: string;
  updated_at: string;
};

type MediaOutlet = {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  place: string | null;
  period: string;
  content_type: string[];

  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type Chart = {
  /** "chart" = iframe Datawrapper (redimensionnée automatiquement) ; "site" = aperçu réactif d'un site web. */
  kind?: "chart" | "site";
  url: string;
  title: string;
  ariaLabel?: string;
  height?: number;
  caption?: string;
};

/** Return the URL if it's a well-formed public https URL, otherwise null. */
function normalizeSiteUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

type Dataviz = {
  id: string;
  title: string;
  publication_type: string | null;
  date_label: string | null;
  description: string | null;
  tools: string[];
  charts: unknown;
  display_order: number | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/redaction", replace: true });
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6">
        <Link
          to="/"
          className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
        >
          ← Retour au site
        </Link>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Tableau de bord</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Connecté en tant qu'administrateur ({user.email})
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          Se déconnecter
        </Button>
      </div>

      <div className="mt-6">
        <Suspense fallback={null}>
          <MfaSetup />
        </Suspense>
      </div>



      <Tabs defaultValue="medias" className="mt-8">
        <TabsList>
          <TabsTrigger value="medias">Médias</TabsTrigger>
          <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          <TabsTrigger value="dataviz">Dataviz</TabsTrigger>
          <TabsTrigger value="projets">Projets</TabsTrigger>
          <TabsTrigger value="parcours">Parcours</TabsTrigger>
          <TabsTrigger value="highlights">Highlights</TabsTrigger>
        </TabsList>
        <TabsContent value="medias" className="mt-6">
          <MediasSection />
        </TabsContent>
        <TabsContent value="portfolio" className="mt-6">
          <Tabs defaultValue="articles">
            <TabsList>
              <TabsTrigger value="articles">Articles</TabsTrigger>
              <TabsTrigger value="instagram">Instagram</TabsTrigger>
              <TabsTrigger value="podcast">Podcast</TabsTrigger>
            </TabsList>
            <TabsContent value="articles" className="mt-6">
              <ArticlesSection />
            </TabsContent>
            <TabsContent value="instagram" className="mt-6">
              <InstagramSection />
            </TabsContent>
            <TabsContent value="podcast" className="mt-6">
              <PodcastSection />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent value="dataviz" className="mt-6">
          <DatavizSection />
        </TabsContent>
        <TabsContent value="projets" className="mt-6">
          <ProjetsSection />
        </TabsContent>
        <TabsContent value="parcours" className="mt-6">
          <Suspense fallback={null}>
            <ParcoursSection />
          </Suspense>
        </TabsContent>
        <TabsContent value="highlights" className="mt-6">
          <HighlightsSection />
        </TabsContent>
      </Tabs>
    </section>
  );
}

/* ---------------- Articles ---------------- */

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

function ArticlesSection() {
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

function MediasSection() {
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
      const { url, mediaType } = await uploadArticleMedia(file, crop);
      setForm((f) => ({ ...f, image_url: url, media_type: mediaType }));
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
    setImageError(null);
  }

  /** Rouvre l'éditeur de recadrage sur le média déjà enregistré. */
  async function editCurrentImage() {
    if (!form.image_url) return;
    setImageError(null);
    setUploading(true);
    try {
      const res = await fetch(form.image_url);
      if (!res.ok) throw new Error("Média inaccessible.");
      const blob = await res.blob();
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
      title: form.title.trim(),
      excerpt: form.excerpt.trim() || null,
      href: form.href.trim() || null,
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
                    src={form.image_url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="h-24 w-32 rounded-md border border-border object-cover"
                  />
                ) : (
                  <img
                    src={form.image_url}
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

/* ---------------- Instagram embed parsing ---------------- */

export function parseInstagramEmbed(raw: string): string | null {
  if (!raw) return null;
  const m = raw.match(/data-instgrm-permalink\s*=\s*["']([^"']+)["']/i);
  if (!m) return null;
  try {
    const u = new URL(m[1]);
    if (!/(^|\.)instagram\.com$/i.test(u.hostname)) return null;
    return `https://www.instagram.com${u.pathname.replace(/\/+$/, "")}/`;
  } catch {
    return null;
  }
}

/* ---------------- Dataviz ---------------- */

function parseDatawrapperEmbed(raw: string): Omit<Chart, "caption"> | null {
  if (!raw || !/<iframe/i.test(raw)) return null;
  const iframeMatch = raw.match(/<iframe\b[^>]*>/i);
  if (!iframeMatch) return null;
  const tag = iframeMatch[0];
  const attr = (name: string): string | null => {
    const re = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i");
    const m = tag.match(re);
    return m ? m[1] : null;
  };
  const rawUrl = attr("src");
  const url = normalizeDatawrapperUrl(rawUrl);
  if (!url) return null;
  const title = attr("title") ?? "";
  const ariaLabel = attr("aria-label") ?? undefined;
  const heightRaw = attr("height");
  const height = heightRaw ? Number.parseInt(heightRaw, 10) : undefined;
  return {
    url,
    title,
    ariaLabel,
    height: Number.isFinite(height) ? height : undefined,
  };
}

function DatavizSection() {
  const [rows, setRows] = useState<Dataviz[] | null>(null);
  const [editing, setEditing] = useState<Dataviz | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    const { data, error } = await supabase
      .from("dataviz_projects")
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
  }, []);

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("dataviz_projects").delete().eq("id", deleteId);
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
          Dataviz{" "}
          {rows ? <span className="text-muted-foreground text-sm">({rows.length})</span> : null}
        </h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          Ajouter une dataviz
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

type ChartRow = Chart & { kind: "chart" | "site"; embed: string; error: string | null };

function chartToRow(c: Partial<Chart>): ChartRow {
  return {
    kind: c.kind === "site" ? "site" : "chart",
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
  initial,
  onClose,
  onSaved,
}: {
  initial: Dataviz | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => {
    const initialCharts: Chart[] = Array.isArray(initial?.charts)
      ? (initial!.charts as Chart[])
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
    if (!chart.embed.trim()) return;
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const charts: Chart[] = [];
    for (const c of form.charts) {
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
    const payload = {
      title: form.title.trim(),
      publication_type: form.publication_type.trim() || null,
      date_label: form.date_label.trim() || null,
      description: form.description.trim() || null,
      tools: form.tools
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean),
      charts: charts as never,
      display_order: form.display_order ? Number(form.display_order) : null,
      is_published: form.is_published,
    };
    const req = initial
      ? supabase.from("dataviz_projects").update(payload).eq("id", initial.id)
      : supabase.from("dataviz_projects").insert(payload);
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
          <DialogTitle>{initial ? "Modifier le projet" : "Nouveau projet dataviz"}</DialogTitle>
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
                  <div className="flex gap-2">
                    {(
                      [
                        { value: "chart", label: "Graphique Datawrapper" },
                        { value: "site", label: "Site web (aperçu réactif)" },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.value}
                        type="button"
                        size="sm"
                        variant={chart.kind === opt.value ? "default" : "outline"}
                        onClick={() =>
                          updateChart(idx, { kind: opt.value, embed: "", error: null })
                        }
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>
                {chart.kind === "site" ? (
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

/* ---------------- Instagram ---------------- */

type InstagramPost = {
  id: string;
  title: string;
  excerpt: string | null;
  reel_url: string;
  outlet: string | null;
  date: string | null;
  display_order: number | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

const emptyInstagram = {
  title: "",
  excerpt: "",
  reel_url: "",
  outlet: "",
  date: "",
  is_published: false,
};

function InstagramSection() {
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

function PodcastSection() {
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

function ProjetsSection() {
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
