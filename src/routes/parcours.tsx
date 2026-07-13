import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/parcours")({
  head: () => ({
    meta: [
      { title: "Parcours — Mathys Gautier" },
      {
        name: "description",
        content:
          "Curriculum vitæ de Mathys Gautier : expériences journalistiques, formations, compétences et langues.",
      },
      { property: "og:title", content: "Parcours — Mathys Gautier" },
      {
        property: "og:description",
        content: "CV : Sciences Po, Université Paris Cité, Helsinki, France Télévisions.",
      },
    ],
  }),
  component: Parcours,
});

interface Entry {
  period: string;
  role: string;
  place: string;
  bullets: string[];
}

const journalisme: Entry[] = [
  {
    period: "Sept. 2025 — Aujourd’hui",
    role: "Créateur de contenus d’actualité — “Chronique 2027”",
    place: "Sciences Po TV",
    bullets: [
      "Réalisation de capsules vidéo sur les élections municipales de 2026 pour le compte Instagram du média.",
    ],
  },
  {
    period: "Juin 2025 — Juillet 2025",
    role: "Journaliste PQR, stage",
    place: "Citoyens.com — Nogent-sur-Marne",
    bullets: [
      "Réalisation d’une quinzaine de reportages dans le Val-de-Marne et en Seine-Saint-Denis (santé, initiatives, culture, sécurité).",
    ],
  },
  {
    period: "Sept. 2024 — Mai 2025",
    role: "Producteur du podcast “Abroad”",
    place: "Radio Germaine",
    bullets: [
      "Préparation et animation de 18 émissions.",
      "Modernisation de la ligne éditoriale du podcast, davantage orientée vers l’actualité.",
    ],
  },
  {
    period: "Janvier 2019",
    role: "Observation en milieu professionnel, stage",
    place: "France Télévisions — Paris",
    bullets: [
      "Suivi de deux journalistes : Justine Weyl (prélèvement à la source) et Linh-Lan Dao (reportage dessiné).",
    ],
  },
];

const autres: Entry[] = [
  {
    period: "Sept. 2025 — Aujourd’hui",
    role: "Étudiant relais et ambassadeur",
    place: "Université Paris Cité",
    bullets: [
      "Accompagnement des étudiant·e·s sur les questions de bourses et de logement.",
      "Contribution à l’organisation d’événements d’intégration.",
    ],
  },
  {
    period: "Mai 2023 — Avril 2024",
    role: "Parcours civique, stage",
    place: "e-Enfance / 3018 — Paris",
    bullets: [
      "Collaboration à la construction du plaidoyer de l’association.",
      "Support aux actions de communication et prise en charge de projets sur les risques du numérique.",
    ],
  },
];

const formations: Entry[] = [
  {
    period: "2022 — 2026",
    role: "BASc “Algorithmes et décisions”",
    place: "Sciences Po Paris & Université Paris Cité",
    bullets: [
      "Bachelor of Arts and Sciences — GPA 4.0/4.0, mention Cum Laude (Top 10 %) en 2e année.",
      "Licence de Mathématiques, parcours Données — mention Très bien en L1 et L2.",
    ],
  },
  {
    period: "2024 — 2025",
    role: "Échange — Politics, Media and Communication",
    place: "University of Helsinki, Finlande",
    bullets: ["Semestre d’échange consacré aux médias, à la politique et à la communication."],
  },
];

function Section({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <div className="grid gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]">
      <h2 className="font-serif text-3xl leading-tight">{title}</h2>
      <ol className="space-y-10">
        {entries.map((e) => (
          <li key={e.role} className="grid gap-3 sm:grid-cols-[180px_1fr] sm:gap-8">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {e.period}
            </p>
            <div>
              <h3 className="font-serif text-xl leading-snug">{e.role}</h3>
              <p className="mt-1 text-sm italic text-muted-foreground">{e.place}</p>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-foreground/85">
                {e.bullets.map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-2 h-px w-4 shrink-0 bg-foreground/40" aria-hidden />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Parcours() {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <header className="mb-16 max-w-3xl">
        <p className="eyebrow text-copper">Curriculum vitæ</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          <em className="text-copper not-italic">Parcours</em>
        </h1>
        <p className="mt-6 max-w-2xl text-muted-foreground">
          Actuellement en double-diplôme à Sciences Po Paris (économie et sociologie)
          et à l’Université Paris Cité (mathématiques). Rejoint l’École de Journalisme
          de Sciences Po en août avec l’objectif de s’épanouir dans le
          datajournalisme et l’OSINT.
        </p>
      </header>

      <Section title="Expériences journalistiques" entries={journalisme} />
      <Section title="Autres expériences" entries={autres} />
      <Section title="Formations" entries={formations} />

      <div className="grid gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]">
        <h2 className="font-serif text-3xl leading-tight">Compétences & langues</h2>
        <dl className="grid gap-8 sm:grid-cols-2">
          {[
            { k: "Programmation", v: "Python · SQL · R" },
            { k: "Montage", v: "Adobe Premiere Pro · Photoshop · Audacity" },
            { k: "Bureautique", v: "Suite Office (Excel, PowerPoint, Word)" },
            { k: "Autre", v: "Permis B (en cours d’obtention)" },
            { k: "Anglais", v: "Avancé — B2+ / C1" },
            { k: "Italien", v: "Intermédiaire — B1+" },
          ].map((c) => (
            <div key={c.k}>
              <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {c.k}
              </dt>
              <dd className="mt-2 font-serif text-lg">{c.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
