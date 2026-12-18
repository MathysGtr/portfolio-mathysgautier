import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { RichText } from "@/components/RichText";
import { parseFactValues } from "@/lib/fact-values";
import { ParcoursEntryCard, ParcoursHeader, parcoursQueryOptions, toEntry, type Entry } from "@/components/ParcoursParts";

export const Route = createFileRoute("/parcours")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Parcours et CV — Mathys Gautier" },
      {
        name: "description",
        content:
          "Rédactions, formations et engagements bénévoles : découvrez les jalons du parcours de Mathys Gautier dans le journalisme et ailleurs, ainsi que son CV.",
      },
      { name: "robots", content: "noimageindex" },
      { property: "og:title", content: "Parcours et CV — Mathys Gautier" },

      {
        property: "og:description",
        content:
          "Rédactions, formations et engagements bénévoles : découvrez les jalons du parcours de Mathys Gautier dans le journalisme et ailleurs, ainsi que son CV.",
      },
      { property: "og:url", content: "https://mathysgautier.com/parcours" },
    ],
    links: [{ rel: "canonical", href: "https://mathysgautier.com/parcours" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          name: "Parcours et CV — Mathys Gautier",
          description: "Rédactions, formations et engagements bénévoles : découvrez les jalons du parcours de Mathys Gautier dans le journalisme et ailleurs, ainsi que son CV.",
          url: "https://mathysgautier.com/parcours",
          isPartOf: {
            "@type": "WebSite",
            name: "Mathys Gautier",
            url: "https://mathysgautier.com",
          },
          about: {
            "@type": "Person",
            name: "Mathys Gautier",
            jobTitle: "Journaliste",
            url: "https://mathysgautier.com",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Accueil",
              item: "https://mathysgautier.com/",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Parcours",
              item: "https://mathysgautier.com/parcours",
            },
          ],
        }),
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(parcoursQueryOptions),
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-5xl px-6 py-24 text-sm">
      {error instanceof Error ? error.message : "Une erreur est survenue."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-5xl px-6 py-24 text-sm">Contenu introuvable.</div>
  ),
  component: Parcours,
});


const FACT_SLUGS = new Set(["competences", "langues"]);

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
          const items = parseFactValues(c.v);
          return (
            <div key={c.k}>
              <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{c.k}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-foreground/85">
                <ul className="space-y-1">
                  {items.map((item, i) => (
                    <li key={i}>
                      <RichText
                        className="[&_a]:border-b [&_a]:border-border [&_a]:transition hover:[&_a]:border-muted-foreground [&_p]:m-0"
                        html={item}
                      />
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function Section({ id, title, entries }: { id: string; title: string; entries: Entry[] }) {
  const groups = entries.reduce<{ place: string; entries: Entry[] }[]>((result, entry) => {
    const existingGroup = result.find((group) => group.place === entry.place);
    if (existingGroup) {
      existingGroup.entries.push(entry);
    } else {
      result.push({ place: entry.place, entries: [entry] });
    }
    return result;
  }, []);

  return (
    <div
      id={id}
      className="grid scroll-mt-24 gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]"
    >
      <h2 className="font-serif text-3xl leading-tight">{title}</h2>
      <ol className="space-y-14">
        {groups.map((group) => (
          <li key={group.place}>
            <h3 className="font-serif text-2xl font-semibold leading-tight text-foreground">
              {group.place}
            </h3>

            <ol className="relative mt-7 ml-1 space-y-10 border-l border-ocean/35 pl-7 sm:ml-3 sm:pl-10">
              {group.entries.map((e) => (
                <ParcoursEntryCard key={`${e.role}-${e.period}`} entry={e} />
              ))}
            </ol>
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
    data.facts.filter((f) => f.category === category).map((f) => ({ k: f.label, v: f.value }));

  const sections = data.categories.map((c) => ({ id: c.slug, label: c.label }));

  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <div className="relative mb-8 overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
        <ParcoursHeader />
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
