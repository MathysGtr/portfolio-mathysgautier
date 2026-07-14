import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/projets")({
  head: () => ({
    meta: [
      { title: "Projets — Mathys Gautier" },
      {
        name: "description",
        content:
          "Brouillons, ratures et projets personnels de Mathys Gautier : travaux d’école et expérimentations, jamais publiés dans un média.",
      },
      { property: "og:title", content: "Projets — Mathys Gautier" },
      {
        property: "og:description",
        content:
          "L’envers du décor : brouillons, exercices de cours et projets personnels jamais publiés.",
      },
    ],
  }),
  component: Projets,
});

interface Project {
  kicker: string; // eyebrow / rubrique
  title: string;
  titleAccent?: string; // portion of the title rendered in copper italic
  lede: string; // chapô
  meta: { label: string; value: string }[];
  body: string[]; // paragraphes
  pullQuote?: string;
}

const projects: Project[] = [
  // Placeholder editorial entry — remplace-le / ajoute d'autres projets ici.
  {
    kicker: "Projet universitaire — Sciences Po",
    title: "Un titre de projet en une phrase,",
    titleAccent: "posé comme une accroche.",
    lede:
      "Chapô éditorial en italique : deux ou trois lignes qui plantent le décor, annoncent l’angle et donnent envie d’entrer dans le texte.",
    meta: [
      { label: "Année", value: "2025" },
      { label: "Format", value: "Enquête écrite" },
      { label: "Cadre", value: "Cours de journalisme narratif" },
    ],
    body: [
      "Premier paragraphe : contexte du projet, cadre pédagogique ou personnel, ce qui a motivé le sujet. Le ton reste sobre, proche du reportage — pas de résumé de compétences.",
      "Deuxième paragraphe : le cœur du travail. Ce qui a été fait, comment, avec quelles sources ou quels outils. Un détail concret vaut mieux qu’une généralité.",
      "Troisième paragraphe : ce qui reste, ce qui a raté, ce qui a été appris. C’est ici que la rature devient intéressante.",
    ],
    pullQuote:
      "Une phrase forte, extraite du texte ou pensée comme exergue, mise en avant pour rythmer la lecture.",
  },
];

function ProjectArticle({ p, index }: { p: Project; index: number }) {
  const num = String(index + 1).padStart(2, "0");
  return (
    <article className="relative pt-14">
      {/* filet noir haut */}
      <div className="absolute inset-x-0 top-0 h-px bg-foreground" aria-hidden />

      <header className="grid gap-8 lg:grid-cols-[auto_1fr] lg:gap-12">
        <div className="flex items-baseline gap-3 lg:flex-col lg:items-start lg:gap-1">
          <span className="font-serif text-4xl text-copper">{num}</span>
          <span className="text-[0.65rem] uppercase tracking-[0.28em] text-muted-foreground">
            {p.kicker}
          </span>
        </div>
        <div>
          <h2 className="font-serif text-4xl leading-[1.05] sm:text-5xl">
            {p.title}
            {p.titleAccent && (
              <>
                {" "}
                <em className="text-copper">{p.titleAccent}</em>
              </>
            )}
          </h2>
          <p className="mt-6 max-w-2xl font-serif text-lg italic leading-relaxed text-foreground/80">
            {p.lede}
          </p>
        </div>
      </header>

      <dl className="mt-10 grid gap-6 border-y border-border py-5 sm:grid-cols-3">
        {p.meta.map((m) => (
          <div key={m.label}>
            <dt className="text-[0.6rem] uppercase tracking-[0.28em] text-muted-foreground">
              {m.label}
            </dt>
            <dd className="mt-1 font-serif text-base">{m.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6 text-base leading-relaxed text-foreground/85 first:[&>p:first-of-type]:first-letter:float-left first:[&>p:first-of-type]:first-letter:pr-2 first:[&>p:first-of-type]:first-letter:font-serif first:[&>p:first-of-type]:first-letter:text-6xl first:[&>p:first-of-type]:first-letter:leading-[0.85] first:[&>p:first-of-type]:first-letter:text-copper">
          {p.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        {p.pullQuote && (
          <aside className="border-l-2 border-copper pl-5 lg:pt-2">
            <p className="font-serif text-2xl italic leading-snug text-foreground/90">
              «&nbsp;{p.pullQuote}&nbsp;»
            </p>
          </aside>
        )}
      </div>
    </article>
  );
}

function Projets() {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <header className="max-w-3xl">
        <p className="eyebrow text-copper">L’envers du décor</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          Projets, <em className="text-copper">brouillons</em> &amp; ratures.
        </h1>
        <p className="mt-6 text-base leading-relaxed text-muted-foreground">
          Cette page rassemble mes travaux réalisés en dehors des rédactions&nbsp;:
          exercices de cours, expérimentations et projets plus personnels — jamais
          publiés dans un média, mais parfois plus révélateurs de mon ambition
          et de mon approche que ce qui l’a été.
        </p>
      </header>

      <div className="mt-20 space-y-24">
        {projects.map((p, i) => (
          <ProjectArticle key={p.title} p={p} index={i} />
        ))}
      </div>
    </section>
  );
}
