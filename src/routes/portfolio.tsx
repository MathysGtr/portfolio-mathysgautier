import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { InstagramEmbed } from "@/components/InstagramEmbed";
import { articleAnchorId } from "@/components/CommandPalette";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MediaSection, Reveal, useReveal } from "@/components/portfolio-scroll";

/** <li> avec fondu à l'entrée dans le viewport (désactivé si prefers-reduced-motion). */
function RevealLi({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const { ref, className: revealClass } = useReveal<HTMLLIElement>();
  return (
    <li ref={ref} id={id} className={`${className} ${revealClass}`}>
      {children}
    </li>
  );
}

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Mes réalisations — Mathys Gautier" },
      {
        name: "description",
        content:
          "Réalisations journalistiques de Mathys Gautier : datajournalisme au Parisien, reportages en PQR (Citoyens.com), vidéos Sciences Po TV et podcast Radio Germaine.",
      },
      { property: "og:title", content: "Mes réalisations — Mathys Gautier" },
      {
        property: "og:description",
        content: "Datajournalisme, PQR, vidéo et podcast — une sélection classée par expérience.",
      },
      { property: "og:url", content: "/portfolio" },
    ],
    links: [{ rel: "canonical", href: "/portfolio" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Portfolio de Mathys Gautier",
          url: "/portfolio",
          author: { "@type": "Person", name: "Mathys Gautier" },
          about: "Datajournalisme, PQR, vidéo et podcast",
        }),
      },
    ],
  }),
  component: Portfolio,
});

type Access = "Abonnés" | "Gratuit";

interface Article {
  title: string;
  excerpt: string;
  href: string;
  date: string; // ISO YYYY-MM-DD
  dateLabel: string;
  access: Access;
  favorite?: boolean;
  coauthor?: string;
  section?: "Articles" | "Dossiers";
  imageUrl?: string;
  imageCredit?: string;
  imageAlt?: string;
}

interface MediaOutlet {
  slug: string;
  eyebrow: string;
  title: string;
  place: string | null;
  period: string;
  display_order: number;
  content_type: "articles" | "instagram" | "podcast";
}

type OutletArticle = Article & { outlet: string };
type OutletChronique = ChroniqueItem & { outlet: string; date: string };
type OutletEpisode = Episode & { outlet: string; date: string };

const OUTLET_FOOTER: Record<string, { prefix: string; href: string; label: string }> = {
  parisien: {
    prefix: "Retrouver toutes les publications sur",
    href: "https://www.leparisien.fr/auteur/mathys-gautier/",
    label: "leparisien.fr/auteur/mathys-gautier",
  },
  citoyens: {
    prefix: "Retrouver l’ensemble des publications sur",
    href: "https://citoyens.com/",
    label: "citoyens.com",
  },
  "sciences-po-tv": {
    prefix: "Retrouver toutes les vidéos sur",
    href: "https://www.instagram.com/sciencespotv/",
    label: "instagram.com/sciencespotv",
  },
  "radio-germaine": {
    prefix: "Retrouver tous les épisodes sur",
    href: "https://podcasts.apple.com/my/podcast/radio-germaine/id1439013432",
    label: "Apple Podcasts — Radio Germaine",
  },
};

interface ChroniqueItem {
  title: string;
  excerpt: string;
  reelUrl: string;
}

interface Episode {
  n: string;
  title: string;
  excerpt: string;
  apple: string;
  spotify: string;
  duration: string;
  favorite?: boolean;
}

const MONTHS_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

function formatDateLabel(iso: string): string {
  // iso is "YYYY-MM-DD"
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_FR[m - 1]} ${y}`;
}

function SectionHeader({
  eyebrow,
  title,
  place,
  period,
  intro,
}: {
  eyebrow: string;
  title: string;
  place?: string;
  period: string;
  intro?: string;
}) {
  return (
    <header className="border-t border-border pt-12">
      <p className="eyebrow">{eyebrow}</p>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-serif text-4xl leading-tight sm:text-5xl">{title}</h2>
        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{period}</p>
      </div>
      {place && <p className="mt-2 text-sm italic text-muted-foreground">{place}</p>}
      {intro && <p className="mt-6 max-w-2xl text-sm leading-relaxed text-foreground/80">{intro}</p>}
    </header>
  );
}

function ArticleCard({ a, isNew }: { a: Article; isNew?: boolean }) {
  return (
    <a
      href={a.href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col justify-between border border-border bg-background p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-secondary hover:shadow-[0_10px_30px_-20px_rgba(0,0,0,0.35)]"
    >
      <div>
        <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          <span className="flex items-center gap-2">
            {a.dateLabel}
            {isNew && (
              <span className="rounded-full bg-copper px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.2em] text-paper">
                Nouveau
              </span>
            )}
          </span>
          <span className="flex items-center gap-2">
            {a.favorite && (
              <span
                title="Coup de cœur"
                aria-label="Coup de cœur"
                className="text-base leading-none text-red-600 transition-transform duration-300 group-hover:scale-110"
              >
                ♥
              </span>
            )}
            <span className="rounded-full border border-border px-2 py-0.5">{a.access}</span>
          </span>
        </div>
        <h3 className="mt-5 font-serif text-xl leading-snug decoration-muted-foreground underline-offset-4 group-hover:underline">
          {a.title}
        </h3>
        {a.imageUrl && (
          <figure className="mt-4">
            <img
              src={a.imageUrl}
              alt={a.imageAlt ?? ""}
              loading="lazy"
              className="h-32 w-full rounded-md border border-border object-cover sm:h-40"
            />
            {a.imageCredit && (
              <figcaption className="mt-1.5 text-[0.65rem] text-muted-foreground">{a.imageCredit}</figcaption>
            )}
          </figure>
        )}
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>

        {a.coauthor && <p className="mt-3 text-xs italic text-muted-foreground">Écrit avec {a.coauthor}</p>}
      </div>
      <p className="mt-6 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground decoration-muted-foreground underline-offset-4 transition-colors group-hover:text-copper group-hover:underline">
        Lire l’article
      </p>
    </a>
  );
}

function sortDesc(list: Article[]) {
  const byDateDesc = (a: Article, b: Article) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  const favs = list.filter((a) => a.favorite).sort(byDateDesc);
  const rest = list.filter((a) => !a.favorite).sort(byDateDesc);
  return [...favs, ...rest];
}

type Filter = "all" | "fav" | "gratuit" | "abonnes";

function Portfolio() {
  const [filter, setFilter] = useState<Filter>("all");
  const [outlets, setOutlets] = useState<MediaOutlet[]>([]);
  const [allArticles, setAllArticles] = useState<OutletArticle[]>([]);
  const [parisien, setParisien] = useState<Article[]>([]);
  const [citoyens, setCitoyens] = useState<Article[]>([]);
  const [allChroniques, setAllChroniques] = useState<OutletChronique[]>([]);
  const [allEpisodes, setAllEpisodes] = useState<OutletEpisode[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [articlesRes, igRes, podcastRes, outletsRes] = await Promise.all([
        supabase
          .from("articles")
          .select("title,excerpt,href,date,outlet,section,access,favorite,coauthor,image_url,image_credit,image_alt")
          .eq("is_published", true),
        supabase
          .from("instagram_posts")
          .select("title,excerpt,reel_url,outlet,date,display_order,created_at")
          .eq("is_published", true)
          .order("display_order", { ascending: true, nullsFirst: false })
          .order("created_at", { ascending: true }),
        supabase
          .from("podcast_episodes")
          .select(
            "episode_label,title,excerpt,apple_url,spotify_url,duration,favorite,outlet,date,display_order,created_at",
          )
          .eq("is_published", true)
          .order("display_order", { ascending: true, nullsFirst: false })
          .order("created_at", { ascending: true }),
        supabase
          .from("media_outlets")
          .select("slug,eyebrow,title,place,period,display_order,content_type")
          .eq("is_published", true)
          .order("display_order", { ascending: true, nullsFirst: false }),
      ]);
      if (cancelled) return;

      const rows = articlesRes.data ?? [];
      const mapArticle = (r: (typeof rows)[number]): Article => ({
        title: r.title,
        excerpt: r.excerpt ?? "",
        href: r.href ?? "",
        date: r.date ?? "",
        dateLabel: formatDateLabel(r.date ?? ""),
        access: (r.access as Access | null) ?? "Gratuit",
        favorite: r.favorite ?? undefined,
        coauthor: r.coauthor ?? undefined,
        section: (r.section as "Articles" | "Dossiers" | null) ?? undefined,
        imageUrl: r.image_url ?? undefined,
        imageCredit: r.image_credit ?? undefined,
        imageAlt: r.image_alt ?? undefined,
      });

      setParisien(rows.filter((r) => r.outlet === "parisien").map(mapArticle));
      setCitoyens(rows.filter((r) => r.outlet === "citoyens").map(mapArticle));
      setAllArticles(rows.map((r) => ({ ...mapArticle(r), outlet: r.outlet })));
      setOutlets((outletsRes.data ?? []) as MediaOutlet[]);

      setAllChroniques(
        (igRes.data ?? []).map((r) => ({
          title: r.title,
          excerpt: r.excerpt ?? "",
          reelUrl: r.reel_url ?? "",
          outlet: r.outlet ?? "",
          date: r.date ?? "",
        })),
      );

      setAllEpisodes(
        (podcastRes.data ?? []).map((r) => ({
          n: r.episode_label,
          title: r.title,
          excerpt: r.excerpt ?? "",
          apple: r.apple_url ?? "",
          spotify: r.spotify_url ?? "",
          duration: r.duration ?? "",
          favorite: r.favorite ?? undefined,
          outlet: r.outlet ?? "",
          date: r.date ?? "",
        })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const newestHrefs = useMemo(() => {
    const all = [...parisien, ...citoyens];
    const sorted = [...all].sort((a, b) => (a.date < b.date ? 1 : -1));
    return new Set(sorted.slice(0, 3).map((a) => a.href));
  }, [parisien, citoyens]);

  const applyFilter = (list: Article[]) => {
    if (filter === "fav") return list.filter((a) => a.favorite);
    if (filter === "gratuit") return list.filter((a) => a.access === "Gratuit");
    if (filter === "abonnes") return list.filter((a) => a.access === "Abonnés");
    return list;
  };

  const applyEpisodeFilter = (list: Episode[]) => {
    if (filter === "fav") return list.filter((ep) => ep.favorite);
    if (filter === "abonnes") return [];
    return list;
  };

  // Scroll vers un article ciblé depuis la palette de commande (hash de l'URL).
  useEffect(() => {
    if (allArticles.length === 0) return;
    const raw = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
    if (!raw) return;
    let cancelled = false;
    let tries = 0;
    const tick = () => {
      if (cancelled) return;
      const el = document.getElementById(raw);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (tries++ < 20) setTimeout(tick, 100);
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [allArticles]);

  // Tri automatique des médias par la date la plus récente de leur contenu publié.
  // Un média sans contenu publié est retiré.
  const sortedOutlets = useMemo(() => {
    const maxDate = (o: MediaOutlet): string => {
      const dates: string[] =
        o.content_type === "articles"
          ? allArticles
              .filter((a) => a.outlet === o.slug)
              .map((a) => a.date)
              .filter(Boolean)
          : o.content_type === "instagram"
            ? allChroniques
                .filter((c) => c.outlet === o.slug)
                .map((c) => c.date)
                .filter(Boolean)
            : allEpisodes
                .filter((e) => e.outlet === o.slug)
                .map((e) => e.date)
                .filter(Boolean);
      if (dates.length === 0) return "";
      return dates.reduce((a, b) => (a > b ? a : b));
    };
    return outlets
      .map((o) => ({ o, d: maxDate(o) }))
      .filter((x) => x.d !== "")
      .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
      .map((x) => x.o);
  }, [outlets, allArticles, allChroniques, allEpisodes]);

  const filterBtn = (value: Filter, label: React.ReactNode, active: string) => (
    <button
      type="button"
      onClick={() => setFilter(value)}
      className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-[0.18em] transition ${
        filter === value ? active : "border-border text-foreground/70 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      {/* ------- COVER ------- */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-copper" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-copper" aria-hidden />
        <div className="grid gap-8 px-8 py-14 sm:px-12 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <div>
            <p className="text-[0.65rem] uppercase tracking-[0.28em] text-copper">Portfolio</p>
            <h1 className="mt-6 font-serif text-5xl leading-[1.02] sm:text-6xl">
              Mes <em className="text-copper">réalisations</em>
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Du datajournalisme aux podcasts : une liste (presque) exhaustive de mes différentes productions parues !
            </p>
          </div>

          <div className="flex flex-col justify-center lg:col-span-2">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">Ils m’ont accueilli</p>
            <ul className="mt-5 flex flex-col gap-y-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-3">
              {[
                { alt: "Le Parisien", href: "#section-parisien" },
                { alt: "Sciences Po TV", href: "#section-chronique" },
                { alt: "Citoyens.com", href: "#section-citoyens" },
                { alt: "Radio Germaine", href: "#section-abroad" },
                { alt: "France Télévisions", href: "/parcours" },
              ].map((l, i, arr) => (
                <li key={l.alt} className="flex items-center gap-x-4">
                  <span aria-hidden className="inline text-copper-500 sm:hidden">
                    •
                  </span>
                  <a
                    href={l.href}
                    aria-label={`Aller à la section ${l.alt}`}
                    className="group inline-flex items-baseline font-serif text-lg leading-none transition hover:text-copper sm:text-xl"
                  >
                    <span className="border-b border-border transition group-hover:border-muted-foreground">{l.alt}</span>
                  </a>
                  {i < arr.length - 1 && (
                    <span aria-hidden className="hidden text-muted-foreground/60 sm:inline">
                      —
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ------- FILTRES ------- */}
      <div className="sticky top-0 z-30 mt-10 -mx-6 flex flex-wrap items-center gap-3 border-y border-border bg-background/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">Filtre</span>
        {filterBtn("all", "Tout", "border-foreground bg-foreground text-background")}
        {filterBtn(
          "fav",
          <>
            <span className={filter === "fav" ? "text-white" : "text-red-600"}>♥</span>
            Coups de cœur
          </>,
          "border-red-600 bg-red-600 text-white",
        )}
        {filterBtn("gratuit", "Gratuit", "border-foreground bg-foreground text-background")}
        {filterBtn("abonnes", "Abonnés", "border-foreground bg-foreground text-background")}
      </div>

      {/* ------- MÉDIAS (boucle générique depuis media_outlets, triée par date la plus récente) ------- */}
      {sortedOutlets.map((o, idx) => {
        const wrapperClass = `${idx === 0 ? "mt-20" : "mt-24"} scroll-mt-24`;
        const footer = OUTLET_FOOTER[o.slug];

        // ---- ARTICLES ----
        if (o.content_type === "articles") {
          const list = allArticles.filter((a) => a.outlet === o.slug);
          const listSorted = applyFilter(sortDesc(list));
          const hasSections = list.some((a) => a.section);
          const inSection = (name: "Articles" | "Dossiers") =>
            applyFilter(sortDesc(list.filter((a) => a.section === name)));
          return (
            <MediaSection
              key={o.slug}
              id={`section-${o.slug}`}
              className={wrapperClass}
              accentIndex={idx}
              eyebrow={o.eyebrow}
              title={o.title}
              place={o.place ?? undefined}
              period={o.period}
            >
              {hasSections ? (
                <>
                  <div className="mt-10">
                    <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
                      Articles
                    </p>
                    {inSection("Articles").length === 0 ? (
                      <p className="mt-4 text-sm italic text-muted-foreground">
                        Aucun article ne correspond à ce filtre.
                      </p>
                    ) : (
                      <ul className="mt-4 grid gap-px sm:grid-cols-2 lg:grid-cols-3">
                        {inSection("Articles").map((a) => (
                          <RevealLi key={a.href} id={articleAnchorId(a.href)} className="scroll-mt-24">
                            <ArticleCard a={a} isNew={newestHrefs.has(a.href)} />
                          </RevealLi>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="mt-12">
                    <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
                      Dossiers co-écrits
                    </p>
                    {inSection("Dossiers").length === 0 ? (
                      <p className="mt-4 text-sm italic text-muted-foreground">
                        Aucun dossier ne correspond à ce filtre.
                      </p>
                    ) : (
                      <ul className="mt-4 grid gap-px sm:grid-cols-2">
                        {inSection("Dossiers").map((a) => (
                          <RevealLi key={a.href} id={articleAnchorId(a.href)} className="scroll-mt-24">
                            <ArticleCard a={a} isNew={newestHrefs.has(a.href)} />
                          </RevealLi>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-10">
                  <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Articles</p>
                  {listSorted.length === 0 ? (
                    <p className="mt-4 text-sm italic text-muted-foreground">
                      Aucun article ne correspond à ce filtre.
                    </p>
                  ) : (
                    <ul className="mt-4 grid gap-px sm:grid-cols-2 lg:grid-cols-3">
                      {listSorted.map((a) => (
                        <RevealLi key={a.href} id={articleAnchorId(a.href)} className="scroll-mt-24">
                          <ArticleCard a={a} isNew={newestHrefs.has(a.href)} />
                        </RevealLi>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {footer && (
                <p className="mt-6 text-xs text-muted-foreground">
                  {footer.prefix}{" "}
                  <a
                    href={footer.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-b border-foreground hover:opacity-70"
                  >
                    {footer.label}
                  </a>
                </p>
              )}
            </MediaSection>
          );
        }

        // ---- INSTAGRAM ----
        if (o.content_type === "instagram") {
          if (filter === "fav" || filter === "abonnes") return null;
          const list = allChroniques.filter((c) => c.outlet === o.slug);
          if (list.length === 0) return null;
          return (
            <MediaSection
              key={o.slug}
              id={`section-${o.slug}`}
              className={wrapperClass}
              accentIndex={idx}
              eyebrow={o.eyebrow}
              title={o.title}
              place={o.place ?? undefined}
              period={o.period}
            >
              <div className="mt-10 grid gap-10 lg:grid-cols-2">
                {list.map((v) => (
                  <Reveal key={v.reelUrl}>
                    <article className="flex flex-col gap-4">
                      <div className="flex justify-center">
                        <InstagramEmbed url={v.reelUrl} title={v.title} />
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
              {footer && (
                <p className="mt-6 text-xs text-muted-foreground">
                  {footer.prefix}{" "}
                  <a
                    href={footer.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-b border-foreground hover:opacity-70"
                  >
                    {footer.label}
                  </a>
                </p>
              )}
            </MediaSection>
          );
        }

        // ---- PODCAST ----
        if (o.content_type === "podcast") {
          const list = applyEpisodeFilter(allEpisodes.filter((e) => e.outlet === o.slug));
          if (list.length === 0) return null;
          return (
            <MediaSection
              key={o.slug}
              id={`section-${o.slug}`}
              className={wrapperClass}
              accentIndex={idx}
              eyebrow={o.eyebrow}
              title={o.title}
              place={o.place ?? undefined}
              period={o.period}
            >
              <div className="mt-10 overflow-hidden border border-border">
                <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-6 py-4">
                  <div>
                    <p className="font-serif text-xl">Playlist</p>
                    <p className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                      {list.length} épisodes · Saison 3
                    </p>
                  </div>
                  <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                    Saison complète
                  </span>
                </div>
                <ol>
                  {list.map((ep, i) => (
                    <RevealLi
                      key={ep.n}
                      className={`grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-secondary/50 sm:gap-6 ${
                        i !== list.length - 1 ? "border-b border-border" : ""
                      }`}
                    >
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground transition-colors hover:bg-foreground hover:text-background"
                            aria-label={`Écouter ${ep.title}`}
                          >
                            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </button>
                        </PopoverTrigger>
                        <PopoverContent align="start" className="w-56 p-2">
                          <div className="flex flex-col">
                            {ep.apple && (
                              <a
                                href={ep.apple}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-sm px-3 py-2 text-sm transition-colors hover:bg-secondary"
                              >
                                Écouter sur Apple Podcasts
                              </a>
                            )}
                            {ep.spotify && (
                              <a
                                href={ep.spotify}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-sm px-3 py-2 text-sm transition-colors hover:bg-secondary"
                              >
                                Écouter sur Spotify
                              </a>
                            )}
                            {!ep.apple && !ep.spotify && (
                              <p className="px-3 py-2 text-sm text-muted-foreground">
                                Lien d’écoute bientôt disponible.
                              </p>
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <div className="min-w-0">
                        <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                          {ep.n}
                        </p>
                        <h3 className="mt-1 flex items-center gap-2 font-serif text-lg leading-snug">
                          <span>{ep.title}</span>
                          {ep.favorite && (
                            <span
                              title="Coup de cœur"
                              aria-label="Coup de cœur"
                              className="text-base leading-none text-red-600"
                            >
                              ♥
                            </span>
                          )}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{ep.excerpt}</p>
                      </div>
                      <div className="hidden shrink-0 flex-col items-end gap-1 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground sm:flex">
                        <span>{ep.duration}</span>
                      </div>
                    </RevealLi>

                  ))}
                </ol>
              </div>
              {footer && (
                <p className="mt-6 text-xs text-muted-foreground">
                  {footer.prefix}{" "}
                  <a
                    href={footer.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-b border-foreground hover:opacity-70"
                  >
                    {footer.label}
                  </a>
                </p>
              )}
            </MediaSection>
          );
        }

        return null;
      })}

      {/* ------- ANCIENS BLOCS (conservés en commentaire — filet de sécurité) -------
      // Ancien bloc Le Parisien : rendu maintenant automatiquement dans la boucle ci-dessus.
      // Ancien bloc Citoyens.com : idem.
      // Ancien bloc Chronique 2027 (Sciences Po TV / Instagram) : idem.
      // Ancien bloc Abroad (Radio Germaine / Podcast) : idem.
      // L'ordre des sections est désormais dérivé de la date la plus récente du contenu publié
      // de chaque média (articles.date / instagram_posts.date / podcast_episodes.date).
      ------- FIN ANCIENS BLOCS ------- */}
    </section>
  );
}
