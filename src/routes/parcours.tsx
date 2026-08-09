import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Download } from "lucide-react";
import cvAsset from "@/assets/cv.pdf.asset.json";


export const Route = createFileRoute("/parcours")({
  head: () => ({
    meta: [
      { title: "Mon Parcours — Mathys Gautier" },
      {
        name: "description",
        content:
          "Parcours et CV de Mathys Gautier, journaliste : expériences en rédaction, engagements bénévoles dans les médias, formations, compétences data et langues.",
      },
      { name: "robots", content: "noimageindex" },
      { property: "og:title", content: "Mon Parcours — Mathys Gautier" },

      {
        property: "og:description",
        content:
          "CV : École de Journalisme de Sciences Po, Le Parisien, Citoyens.com, France Télévisions, Sciences Po TV, Radio Germaine.",
      },
      { property: "og:url", content: "/parcours" },
    ],
    links: [{ rel: "canonical", href: "/parcours" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(parcoursQueryOptions),
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-5xl px-6 py-24 text-sm">
      {error.message}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-5xl px-6 py-24 text-sm">Contenu introuvable.</div>
  ),
  component: Parcours,
});

interface Entry {
  period: string;
  duration?: string;
  role: string;
  place: string;
  type?: string;
  city?: string;
  logo?: { url: string; alt: string };
  bullets: string[];
  href?: string;
}

type EntryRow = {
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
};

type FactRow = {
  id: string;
  category: string;
  label: string;
  value: string;
  display_order: number;
};

function toEntry(r: EntryRow): Entry {
  return {
    period: r.period,
    duration: r.duration ?? undefined,
    role: r.role,
    place: r.place,
    type: r.type ?? undefined,
    city: r.city ?? undefined,
    logo:
      r.logo_url && r.logo_alt ? { url: r.logo_url, alt: r.logo_alt } : undefined,
    bullets: Array.isArray(r.bullets)
      ? (r.bullets as unknown[]).filter((b): b is string => typeof b === "string")
      : [],
    href: r.href ?? undefined,
  };
}

type CategoryRow = {
  id: string;
  slug: string;
  label: string;
  display_order: number;
};

const parcoursQueryOptions = queryOptions({
  queryKey: ["parcours"],
  queryFn: async () => {
    const [entriesRes, factsRes, categoriesRes] = await Promise.all([
      supabase
        .from("parcours_entries")
        .select(
          "id,category,period,duration,role,place,type,city,logo_url,logo_alt,bullets,href,display_order",
        )
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("parcours_facts")
        .select("id,category,label,value,display_order")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("parcours_categories")
        .select("id,slug,label,display_order")
        .order("display_order", { ascending: true }),
    ]);
    if (entriesRes.error) throw entriesRes.error;
    if (factsRes.error) throw factsRes.error;
    if (categoriesRes.error) throw categoriesRes.error;
    return {
      entries: (entriesRes.data ?? []) as EntryRow[],
      facts: (factsRes.data ?? []) as FactRow[],
      categories: (categoriesRes.data ?? []) as CategoryRow[],
    };
  },
});

const FACT_SLUGS = new Set(["competences", "langues"]);

/** Une valeur peut lister plusieurs éléments (virgules ou retours à la ligne) : on les met en puces. */
function splitFactValue(value: string): string[] {
  return value
    .split(/\r?\n|,/)
    .map((v) => v.trim())
    .filter(Boolean);
}

function FactBlock({
  id,
  title,
  facts,
}: {
  id: string;
  title: string;
  facts: { k: string; v: string }[];
}) {
  return (
    <div
      id={id}
      className="grid scroll-mt-24 gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]"
    >
      <h2 className="font-serif text-3xl leading-tight">{title}</h2>
      <dl className="grid gap-8 sm:grid-cols-2">
        {facts.map((c) => {
          const items = splitFactValue(c.v);
          return (
            <div key={c.k}>
              <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{c.k}</dt>
              <dd className="mt-2 font-serif text-lg">
                {items.length > 1 ? (
                  <ul className="space-y-1">
                    {items.map((item, i) => (
                      <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
                    ))}
                  </ul>
                ) : (
                  <span dangerouslySetInnerHTML={{ __html: items[0] ?? c.v }} />
                )}
              </dd>

            </div>
          );
        })}
      </dl>
    </div>
  );
}

function Section({
  id,
  title,
  entries,
}: {
  id: string;
  title: string;
  entries: Entry[];
}) {
  return (
    <div
      id={id}
      className="grid scroll-mt-24 gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]"
    >
      <h2 className="font-serif text-3xl leading-tight">{title}</h2>
      <ol className="space-y-10">
        {entries.map((e) => (
          <li
            key={`${e.role}-${e.period}`}
            className="grid gap-3 sm:grid-cols-[180px_1fr] sm:gap-8"
          >
            <div className="flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {e.period}
              </p>
              {e.type && (
                <span className="self-start rounded-full bg-copper-50 px-3 py-1 text-xs uppercase tracking-[0.18em] text-copper">
                  {e.type}
                </span>
              )}
            </div>

            <div>
              <h3 className="font-serif text-xl leading-snug">
                {e.href ? (
                  <a href={e.href} className="font-[inherit] transition hover:text-copper">
                    {e.role}
                  </a>
                ) : (
                  e.role
                )}
              </h3>
              {e.place && (
                <p className="mt-2 text-sm italic text-muted-foreground">
                  {e.place}
                  {e.city && <span className="not-italic"> — {e.city}</span>}
                </p>
              )}

              {e.bullets.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-foreground/85">
                  {e.bullets.map((b, i) => (
                    <li key={i}>
                      <span
                        className="[&_a]:border-b [&_a]:border-border [&_a]:transition hover:[&_a]:border-muted-foreground [&_p]:m-0"
                        dangerouslySetInnerHTML={{ __html: b }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Parcours() {
  const { data } = useSuspenseQuery(parcoursQueryOptions);
  const entriesBy = (category: string) =>
    data.entries.filter((e) => e.category === category).map(toEntry);
  const factsBy = (category: string) =>
    data.facts
      .filter((f) => f.category === category)
      .map((f) => ({ k: f.label, v: f.value }));

  const sections = data.categories.map((c) => ({ id: c.slug, label: c.label }));

  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <div className="relative mb-10 overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-copper" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-copper" aria-hidden />
        <header className="max-w-3xl px-8 py-14 sm:px-12 sm:py-16">
          <p className="eyebrow text-copper">Curriculum vitæ</p>
          <h1 className="mt-6 font-display text-5xl leading-[1.05] sm:text-6xl">
            <span className="text-foreground">Mon </span>
            <em className="text-copper">parcours</em>
          </h1>
          <p className="mt-6 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Rédactions, engagements bénévoles et formations : les étapes qui construisent ma pratique
            du journalisme. En fin de page, mes compétences techniques et mes langues de travail.
          </p>
          <a
            href={cvAsset.url}
            download="CV-Mathys-Gautier.pdf"
            className="group mt-8 inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-copper"
          >
            <Download className="h-3.5 w-3.5" aria-hidden />
            <span className="relative">
              Télécharger le CV
              <span className="absolute inset-x-0 -bottom-px h-px origin-left bg-copper transition-transform duration-300 group-hover:scale-x-75" />
            </span>
          </a>
        </header>
      </div>

      {/* ------- SOMMAIRE ------- */}
      <nav
        aria-label="Sommaire du parcours"
        className="flex flex-wrap items-center gap-3 border-y border-border py-4"
      >
        <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          Sommaire
        </span>
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs uppercase tracking-[0.18em] text-foreground/70 transition hover:border-foreground hover:text-foreground"
          >
            {s.label}
          </a>
        ))}
      </nav>

      {data.categories.map((c) =>
        FACT_SLUGS.has(c.slug) ? (
          <FactBlock key={c.slug} id={c.slug} title={c.label} facts={factsBy(c.slug)} />
        ) : (
          <Section key={c.slug} id={c.slug} title={c.label} entries={entriesBy(c.slug)} />
        ),
      )}


    </section>
  );
}
