import { createFileRoute } from "@tanstack/react-router";
import leParisienLogo from "@/assets/logos/leparisien.svg.asset.json";
import citoyensLogo from "@/assets/logos/citoyens.svg.asset.json";
import franceTvLogo from "@/assets/logos/francetv.svg.asset.json";
import sciencesPoTvLogo from "@/assets/logos/sciencespotv.png.asset.json";
import radioGermaineLogo from "@/assets/logos/radiogermaine.png.asset.json";
import parisCiteLogo from "@/assets/logos/parisCite.png.asset.json";
import eenfanceLogo from "@/assets/logos/eenfance.png.asset.json";
import sciencesPoLogo from "@/assets/logos/sciencespo.png.asset.json";
import helsinkiLogo from "@/assets/logos/helsinki.png.asset.json";

export const Route = createFileRoute("/parcours")({
  head: () => ({
    meta: [
      { title: "Mon Parcours — Mathys Gautier" },
      {
        name: "description",
        content:
          "Curriculum vitæ de Mathys Gautier : expériences journalistiques, engagements bénévoles dans les médias, formations, compétences et langues.",
      },
      { property: "og:title", content: "Mon Parcours — Mathys Gautier" },
      {
        property: "og:description",
        content:
          "CV : École de Journalisme de Sciences Po, Le Parisien, Citoyens.com, France Télévisions, Sciences Po TV, Radio Germaine.",
      },
    ],
  }),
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

const journalisme: Entry[] = [
  {
    period: "Mai 2026 — Juillet 2026",
    duration: "3 mois",
    role: "Datajournaliste",
    place: "Le Parisien",
    type: "stage",
    city: "Paris, 75015",
    logo: { url: leParisienLogo.url, alt: "Le Parisien" },
    href: "/portfolio#section-parisien",
    bullets: [
      "Veille, recherche de sujets et de jeux de données traités ensuite sur R.",
      "Rédaction d’articles (décryptages, récit-molette, module interactif) parus en ligne.",
    ],
  },
  {
    period: "Juin 2025 — Juillet 2025",
    duration: "2 mois",
    role: "Journaliste PQR",
    place: "Citoyens.com",
    type: "stage",
    city: "Nogent-sur-Marne, 94130",
    logo: { url: citoyensLogo.url, alt: "Citoyens.com" },
    href: "/portfolio#section-citoyens",
    bullets: [
      "Réalisation d’une quinzaine de reportages dans le Val-de-Marne et en Seine-Saint-Denis (santé, initiatives, culture, sécurité).",
      "Recherche et vérification d’informations, interviews, reportages, photographies, enquêtes, rédaction, participation aux conférences de rédaction.",
    ],
  },
  {
    period: "Janvier 2019",
    duration: "1 semaine",
    role: "Observation en milieu professionnel",
    place: "France Télévisions",
    type: "stage",
    city: "Paris, 75015",
    logo: { url: franceTvLogo.url, alt: "France Télévisions" },
    bullets: [
      "Suivi de deux journalistes : Justine Weyl (reportage sur le prélèvement à la source) et Linh-Lan Dao (reportage sous forme de dessins).",
    ],
  },
];

const autres: Entry[] = [
  {
    period: "Sept. 2025 — Mai 2026",
    duration: "9 mois",
    role: "Étudiant relais et ambassadeur",
    place: "Université Paris Cité",
    type: "job étudiant",
    city: "Paris, 75013",
    logo: { url: parisCiteLogo.url, alt: "Université Paris Cité" },
    bullets: [
      "Accompagnement des étudiant·e·s sur les questions relatives aux bourses et au logement.",
      "Contribution à l’organisation d’évènements visant à l’intégration des étudiant·e·s.",
    ],
  },
  {
    period: "Mai 2023 — Avril 2024",
    duration: "12 mois",
    role: "Parcours civique",
    place: "e-Enfance / 3018",
    type: "stage",
    city: "Paris, 75002",
    logo: { url: eenfanceLogo.url, alt: "e-Enfance / 3018" },
    bullets: [
      "Collaboration à la construction du plaidoyer de l’association.",
      "Support aux actions de communication et prise en charge de projets concernant les risques des usages numériques.",
    ],
  },
];

const engagements: Entry[] = [
  {
    period: "Sept. 2025 — Mai 2026",
    duration: "9 mois",
    role: "Pôle « Chronique 2027 »",
    place: "Sciences Po TV",
    city: "Paris, 75007",
    logo: { url: sciencesPoTvLogo.url, alt: "Sciences Po TV" },
    href: "/portfolio#section-chronique",
    bullets: [
      "Réalisation de capsules vidéo sur les élections municipales de 2026 pour le compte Instagram du média.",
    ],
  },
  {
    period: "Sept. 2024 — Mai 2025",
    duration: "9 mois",
    role: "Producteur du podcast « Abroad »",
    place: "Radio Germaine",
    city: "Paris, 75007",
    logo: { url: radioGermaineLogo.url, alt: "Radio Germaine" },
    href: "/portfolio#section-abroad",
    bullets: [
      "Préparation et animation de 18 émissions en autonomie.",
      "Modernisation de la ligne éditoriale du podcast, davantage tournée vers l’actualité.",
    ],
  },
];

const formations: Entry[] = [
  {
    period: "2026 — 2028",
    duration: "2 ans",
    role: "Master de journalisme",
    place: "École de Journalisme de Sciences Po Paris",
    city: "Paris, 75007",
    logo: { url: sciencesPoLogo.url, alt: "Sciences Po" },
    bullets: [],
  },
  {
    period: "2024 — 2025",
    duration: "1 an",
    role: "Échange universitaire — Politics, Media and Communication",
    place: "University of Helsinki",
    city: "Helsinki, Finlande",
    logo: { url: helsinkiLogo.url, alt: "University of Helsinki" },
    bullets: [],
  },
  {
    period: "2022 — 2026",
    duration: "4 ans",
    role: "BASc « Algorithmes et décisions »",
    place: "Sciences Po Paris & Université Paris Cité",
    city: "Paris, 75007 & 75013",
    logo: { url: sciencesPoLogo.url, alt: "Sciences Po" },
    bullets: [
      "Sciences Po Paris : GPA 4.0 / 4.0, mention « Cum Laude » (Top 10 %) en 2e année.",
      "Université Paris Cité : mention « Très bien » en L1, L2 et L3.",
    ],
  },
];

const sections = [
  { id: "journalisme", label: "Expériences journalistiques" },
  { id: "autres", label: "Autres expériences" },
  { id: "engagements", label: "Engagements bénévoles dans les médias" },
  { id: "formations", label: "Formations" },
  { id: "competences", label: "Compétences" },
  { id: "langues", label: "Langues" },
];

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
                {e.duration && (
                  <span className="normal-case tracking-normal text-foreground/60"> ({e.duration})</span>
                )}
              </p>
              {e.logo && (
                <div className="flex h-10 w-24 items-center justify-start">
                  <img
                    src={e.logo.url}
                    alt={`Logo ${e.logo.alt}`}
                    loading="lazy"
                    className="max-h-10 max-w-[96px] object-contain opacity-90"
                  />
                </div>
              )}
            </div>
            <div>
              {e.href ? (
                <a
                  href={e.href}
                  className="group inline-flex items-baseline gap-2 font-serif text-xl leading-snug transition hover:text-copper"
                >
                  <span className="border-b border-transparent group-hover:border-copper">
                    {e.role}
                  </span>
                  <span aria-hidden className="text-copper transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </a>
              ) : (
                <h3 className="font-serif text-xl leading-snug">{e.role}</h3>
              )}
              {e.place && (
                <p className="mt-1 text-sm italic text-muted-foreground">
                  {e.place}
                  {e.type && <span> — {e.type}</span>}
                  {e.city && <span className="not-italic"> ({e.city})</span>}
                </p>
              )}

              {e.bullets.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-foreground/85">
                  {e.bullets.map((b, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-2 h-px w-4 shrink-0 bg-foreground/40" aria-hidden />
                      <span>{b}</span>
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
  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <header className="mb-10 max-w-3xl">
        <p className="eyebrow text-copper">Curriculum vitæ</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          <span className="text-foreground">Mon </span>
          <em className="text-copper not-italic">Parcours</em>
        </h1>
      </header>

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

      <Section id="journalisme" title="Expériences journalistiques" entries={journalisme} />
      <Section id="autres" title="Autres expériences" entries={autres} />
      <Section id="engagements" title="Engagements bénévoles dans les médias" entries={engagements} />
      <Section id="formations" title="Formations" entries={formations} />

      <div
        id="competences"
        className="grid scroll-mt-24 gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]"
      >
        <h2 className="font-serif text-3xl leading-tight">Compétences</h2>
        <dl className="grid gap-8 sm:grid-cols-2">
          {[
            { k: "Programmation", v: "R · Python · SQL" },
            { k: "Montage", v: "Adobe Premiere Pro · Audacity" },
            { k: "Autre", v: "Permis B (en cours d’obtention)" },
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

      <div
        id="langues"
        className="grid scroll-mt-24 gap-8 border-t border-border py-12 lg:grid-cols-[240px_1fr]"
      >
        <h2 className="font-serif text-3xl leading-tight">Langues</h2>
        <dl className="grid gap-8 sm:grid-cols-2">
          {[
            { k: "Français", v: "Langue maternelle" },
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
