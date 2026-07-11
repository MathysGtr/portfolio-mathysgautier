import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio — Mathys Gautier" },
      {
        name: "description",
        content:
          "Sélection d’articles, reportages et enquêtes : investigation, data, international.",
      },
      { property: "og:title", content: "Portfolio — Mathys Gautier" },
      {
        property: "og:description",
        content: "Articles et reportages classés par thématique.",
      },
    ],
  }),
  component: Portfolio,
});

type Tag = "Investigation" | "Data" | "International";

interface Article {
  n: string;
  title: string;
  excerpt: string;
  outlet: string;
  date: string;
  tag: Tag;
}

const articles: Article[] = [
  {
    n: "01",
    title: "Les angles morts du prélèvement à la source",
    excerpt:
      "Enquête sur les foyers modestes fragilisés par la mensualisation automatique de l’impôt.",
    outlet: "Chronique 2027",
    date: "Mars 2026",
    tag: "Investigation",
  },
  {
    n: "02",
    title: "Cartographier les déserts médicaux du Val-de-Marne",
    excerpt:
      "Visualisation des données de la CPAM commune par commune, croisée avec le terrain.",
    outlet: "Citoyens.com",
    date: "Juillet 2025",
    tag: "Data",
  },
  {
    n: "03",
    title: "Helsinki, laboratoire nordique de la désinformation",
    excerpt:
      "Reportage au cœur du centre européen d’excellence dédié aux menaces hybrides.",
    outlet: "Radio Germaine",
    date: "Février 2025",
    tag: "International",
  },
  {
    n: "04",
    title: "Municipales 2026 : ce que disent les listes",
    excerpt:
      "Analyse des candidatures déposées dans 40 grandes villes françaises.",
    outlet: "Sciences Po TV",
    date: "Janvier 2026",
    tag: "Data",
  },
  {
    n: "05",
    title: "Nogent-sur-Marne : la culture en résistance",
    excerpt:
      "Portraits croisés d’associations qui maintiennent la vie culturelle en périphérie.",
    outlet: "Citoyens.com",
    date: "Juin 2025",
    tag: "Investigation",
  },
  {
    n: "06",
    title: "Abroad — voix étudiantes depuis l’étranger",
    excerpt:
      "Série de 18 émissions consacrée aux trajectoires internationales de la jeunesse.",
    outlet: "Radio Germaine",
    date: "2024 — 2025",
    tag: "International",
  },
];

const filters: Array<Tag | "Tous"> = [
  "Tous",
  "Investigation",
  "Data",
  "International",
];

function Portfolio() {
  const [active, setActive] = useState<Tag | "Tous">("Tous");
  const list = active === "Tous" ? articles : articles.filter((a) => a.tag === active);

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      <header className="max-w-3xl">
        <p className="eyebrow">Portfolio</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          Une sélection d’articles, <em className="text-muted-foreground">reportages</em> et enquêtes.
        </h1>
        <p className="mt-6 text-muted-foreground">
          Classés par thématique — investigation, data et international.
        </p>
      </header>

      <div className="mt-12 flex flex-wrap items-center gap-2 border-b border-border pb-4">
        {filters.map((f) => {
          const isActive = f === active;
          return (
            <button
              key={f}
              onClick={() => setActive(f)}
              className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.18em] transition-colors ${
                isActive
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          );
        })}
        <span className="ml-auto text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {list.length} {list.length > 1 ? "articles" : "article"}
        </span>
      </div>

      <ul className="mt-10 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
        {list.map((a) => (
          <li key={a.n}>
            <article className="group flex h-full cursor-pointer flex-col justify-between bg-background p-8 transition-colors hover:bg-secondary">
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  <span className="font-mono">№ {a.n}</span>
                  <span className="rounded-full border border-border px-2.5 py-0.5">
                    {a.tag}
                  </span>
                </div>
                <h2 className="mt-8 font-serif text-2xl leading-snug transition-colors group-hover:text-foreground">
                  {a.title}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {a.excerpt}
                </p>
              </div>
              <footer className="mt-10 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span className="italic">{a.outlet}</span>
                <span>{a.date}</span>
              </footer>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
