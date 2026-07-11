import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio — Mathys Gautier" },
      {
        name: "description",
        content:
          "Réalisations journalistiques de Mathys Gautier : Le Parisien, Chronique 2027, Citoyens.com, Radio Germaine.",
      },
      { property: "og:title", content: "Portfolio — Mathys Gautier" },
      {
        property: "og:description",
        content:
          "Datajournalisme, PQR, vidéo et podcast — une sélection classée par expérience.",
      },
    ],
  }),
  component: Portfolio,
});

// ---------- LE PARISIEN ----------
interface ParisienItem {
  title: string;
  excerpt: string;
  href: string;
}

const parisien: ParisienItem[] = [
  {
    title: "Page auteur — retrouvez l’ensemble de mes articles",
    excerpt:
      "Datajournalisme au sein de la rédaction du Parisien : enquêtes, cartographies et visualisations.",
    href: "https://www.leparisien.fr/auteur/mathys-gautier/",
  },
];

// ---------- CITOYENS.COM ----------
interface CitoyensItem {
  title: string;
  excerpt: string;
  href: string;
  date: string;
  access: "Abonnés" | "Gratuit";
  coauthor?: string;
  section: "Articles" | "Dossiers";
}

const citoyens: CitoyensItem[] = [
  {
    title:
      "Brique par brique, l’hôpital universitaire Mondor de Créteil conforte sa place dans le Grand Paris de la santé",
    excerpt:
      "Reportage au cœur du chantier de l’hôpital Mondor, qui prépare l’avenir hospitalier du Val-de-Marne.",
    href: "https://94.citoyens.com/2025/brique-par-brique-lhopital-universitaire-mondor-de-creteil-conforte-sa-place-dans-le-grand-paris-de-la-sante,12-06-2025.html",
    date: "12 juin 2025",
    access: "Abonnés",
    section: "Articles",
  },
  {
    title:
      "Au cimetière parisien de Thiais, un hommage aux personnes qui ont donné leur corps à la science",
    excerpt:
      "Reportage lors de la cérémonie annuelle organisée en mémoire des donateurs anonymes de la faculté de médecine.",
    href: "https://94.citoyens.com/2025/au-cimetiere-parisien-de-thiais-un-hommage-aux-personnes-qui-ont-donne-leur-corps-a-la-science,15-06-2025.html",
    date: "15 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "L’école de voile itinérante jette l’ancre à la base nautique de Choisy-le-Roi",
    excerpt:
      "Immersion à bord de l’école de voile qui initie les jeunes Val-de-Marnais à la navigation sur la Seine.",
    href: "https://94.citoyens.com/2025/lecole-de-voile-itinerante-jette-lancre-a-la-base-nautique-de-choisy-le-roi,17-06-2025.html",
    date: "17 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "“C’est la première fois que je vois une poule” : les gallinacées débarquent à Charenton-le-Pont",
    excerpt:
      "Reportage dans une école de Charenton où des poules pédagogiques éveillent les enfants à la nature.",
    href: "https://94.citoyens.com/2025/cest-la-premiere-fois-que-je-vois-une-poule-les-gallinacees-debarquent-a-charenton-le-pont,19-06-2025.html",
    date: "19 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "Concours de cuisine : les collégiennes de Pantin vont défendre la France à Montréal",
    excerpt:
      "Portrait de trois collégiennes de Pantin sélectionnées pour représenter la France dans un concours culinaire international.",
    href: "https://94.citoyens.com/2025/concours-cuisine-les-collegiennes-de-pantin-vont-defendre-la-france-a-montreal,19-06-2025.html",
    date: "19 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "Le Bus du Cœur des Femmes à Bobigny : pause santé pour toutes et dépistages gratuits",
    excerpt:
      "Reportage à Bobigny, où un bus itinérant propose dépistages cardiovasculaires et gynécologiques aux femmes précaires.",
    href: "https://94.citoyens.com/2025/le-bus-du-coeur-des-femmes-a-bobigny-pause-sante-pour-toutes-et-depistages-gratuits,02-07-2025.html",
    date: "2 juillet 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "Piscine, sports, concerts, retransmissions… le château de Vincennes retrouve l’esprit des JO",
    excerpt:
      "Un an après les Jeux, le château de Vincennes se transforme en village estival populaire et sportif.",
    href: "https://94.citoyens.com/2025/piscine-sports-concerts-retransmissions-le-chateau-de-vincennes-retrouve-lesprit-des-jo,15-07-2025.html",
    date: "15 juillet 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "“L’eau est vraiment excellente” : la baignade en Marne a ouvert à Saint-Maur-des-Fossés",
    excerpt:
      "Reportage à l’ouverture officielle de la baignade en Marne, une première depuis près d’un siècle.",
    href: "https://94.citoyens.com/2025/leau-est-vraiment-excellente-la-baignade-en-marne-a-ouvert-a-saint-maur-des-fosses,16-07-2025.html",
    date: "16 juillet 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title:
      "Les gaziers en grève contre la fermeture du site d’acheminement GRDF au Kremlin-Bicêtre",
    excerpt:
      "Enquête sur la mobilisation des agents GRDF contre la fermeture d’un site stratégique du Val-de-Marne.",
    href: "https://94.citoyens.com/2025/les-gaziers-en-greve-contre-la-fermeture-du-site-dacheminement-grdf-au-kremlin-bicetre,12-06-2025.html",
    date: "12 juin 2025",
    access: "Abonnés",
    coauthor: "Cécile Dubois",
    section: "Dossiers",
  },
  {
    title:
      "Prolongement de la 18, nouvelle ligne 19… le métro prépare sa boucle de grande couronne en Île-de-France",
    excerpt:
      "Dossier sur les grands chantiers du Grand Paris Express et la future desserte de la grande couronne.",
    href: "https://94.citoyens.com/2025/prolongement-de-la-18-vers-nanterre-et-boissy-saint-leger-nouvelle-ligne-19-le-metro-prepare-sa-boucle-de-grande-couronne-en-ile-de-france,22-06-2025.html",
    date: "22 juin 2025",
    access: "Abonnés",
    coauthor: "Cécile Dubois",
    section: "Dossiers",
  },
];

// ---------- CHRONIQUE 2027 ----------
const chronique2027 = [
  {
    title: "Municipales 2026 : la réforme de la loi PLM",
    excerpt:
      "Capsule vidéo décryptant la réforme de la loi PLM en vue des élections municipales de 2026 à Paris, Lyon et Marseille.",
    reelId: "DRaRPNzDvZY",
    href: "https://www.instagram.com/sciencespotv/reel/DRaRPNzDvZY/",
  },
];

// ---------- ABROAD ----------
interface Episode {
  n: string;
  title: string;
  excerpt: string;
  apple: string;
  spotify: string;
}

const abroad: Episode[] = [
  {
    n: "S3 · E1",
    title: "Multiplier les expériences professionnelles en 3A × États-Unis",
    excerpt: "Avec Sarah Laurent, retour sur une année américaine entre stages et découvertes.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000669524035",
    spotify: "https://open.spotify.com/episode/79R9xtWRAh0BJ2LUhDgLK7",
  },
  {
    n: "S3 · E2",
    title: "Dépasser la barrière linguistique (pt. 1) × Espagne",
    excerpt: "Avec Louna Ottavy, comment apprivoiser une nouvelle langue au quotidien.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000671077126",
    spotify: "https://open.spotify.com/episode/2UQSJJDoXxjtL8rAInag0p",
  },
  {
    n: "S3 · E3",
    title: "Dépasser la barrière linguistique (pt. 2) × Angleterre",
    excerpt: "Charlotte Martin raconte son immersion outre-Manche entre études et vie locale.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000672801888",
    spotify: "https://open.spotify.com/episode/4fZ8Z30GrSMaLEqWmVHMmN",
  },
  {
    n: "S3 · E4",
    title: "Voyager en 3A × Suède",
    excerpt: "Azra Ersevik partage ses road-trips et découvertes scandinaves durant son échange.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000674539133",
    spotify: "https://open.spotify.com/episode/2v4kPYuff1WjIXRueQwbha",
  },
  {
    n: "S3 · E5",
    title: "Partir au Moyen-Orient × Égypte",
    excerpt: "Amira Zargouni et Nathan Gombert reviennent sur leur année au Caire.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000676304025",
    spotify: "https://open.spotify.com/episode/1DxmxFWENG7BL3TjLe90uE",
  },
  {
    n: "S3 · E6",
    title: "Réaliser une année mixte × Pacifique Sud",
    excerpt: "Simon Delaveau raconte son année entre stages et exploration océanienne.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000677999643",
    spotify: "https://open.spotify.com/episode/2aMlUJ4XTLQaJGkF39wXei",
  },
  {
    n: "S3 · E7",
    title: "Partir en Asie centrale × Kirghizistan",
    excerpt: "Jacob Cabot évoque son échange dans un pays méconnu d’Asie centrale.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000678711236",
    spotify: "https://open.spotify.com/episode/3sj4ZQGoLSh2JYrU3aKvdF",
  },
  {
    n: "S3 · E8",
    title: "Les élections américaines vues par nos 3As",
    excerpt: "Lili Cordese, Cléophée Papon, Paloma Lilois et Liam Piorowicz décryptent la présidentielle US depuis le terrain.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000680356038",
    spotify: "https://open.spotify.com/episode/3EV4bybYt6nrHBL1DOcYHk",
  },
  {
    n: "S3 · E9",
    title: "Expliquer le succès des pays asiatiques (pt. 1) × Japon",
    excerpt: "Alix Pasqualini et Selin Acar racontent leur échange à Tokyo et Kyoto.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000681938973",
    spotify: "https://open.spotify.com/episode/470helGhIxo4BDaDiC92XS",
  },
  {
    n: "S3 · E10",
    title: "Partir en Océanie × Nouvelle-Zélande",
    excerpt: "Émilie Savy dévoile son année aux antipodes, entre paysages et culture maorie.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000683576298",
    spotify: "https://open.spotify.com/episode/6rqE3FU7QpX19g9xgxgQ5V",
  },
  {
    n: "S3 · E11",
    title: "Partir au Proche-Orient × Turquie",
    excerpt: "Sophie Brun et Sybille Douvillez partagent leur immersion à Istanbul.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000685415836",
    spotify: "https://open.spotify.com/episode/50CxR3IJaoFzVEa8HrXHjT",
  },
  {
    n: "S3 · E12",
    title: "Partir en Afrique de l’Ouest × Ghana et Sénégal",
    excerpt: "Zélie Barreteau et Salomé Chabert racontent deux échanges africains contrastés.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000690266404",
    spotify: "https://open.spotify.com/episode/3yZ9IdP3u6qKgf7h8tje5S",
  },
  {
    n: "S3 · E13",
    title: "L’œil des 3As — Catastrophes naturelles aux Philippines",
    excerpt: "Arthur Cailleau et Orane Longue témoignent des typhons vécus sur place.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000695017799",
    spotify: "https://open.spotify.com/episode/0aXmoARKbuoSvebEJukOhG",
  },
  {
    n: "S3 · E14",
    title: "Expliquer le succès des pays asiatiques (pt. 2) × Chine",
    excerpt: "Anna Mazzei, Apolline Mutin, Aurélie Retory et Elsa Bourdonneau racontent leur année en Chine.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000698368670",
    spotify: "https://open.spotify.com/episode/4qOS6GjfpEdkdXpAiWtOtb",
  },
  {
    n: "S3 · E15",
    title: "Partir en Europe du Sud × Italie",
    excerpt: "Noé Viland, Léonard Im Bora, Mathéo Salot et Daphné Ozcelik célèbrent la dolce vita académique.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000700373491",
    spotify: "https://open.spotify.com/episode/4KevgbAVFdK9zu5w0IB33g",
  },
  {
    n: "S3 · E16",
    title: "Partir en Amérique latine × Road-trip en 3A",
    excerpt: "Zoé Gallou et Judith Guillemot racontent leur traversée du continent sud-américain.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000702306145",
    spotify: "https://open.spotify.com/episode/4CSrCRkjrVIjEBhIUm0d5c",
  },
  {
    n: "S3 · E17",
    title: "Partir en Amérique du Nord × Canada",
    excerpt: "Nathan Parlebas, Lydie Sommereisen, Maya Pinsolle et Pamina Piovesan racontent leurs mois canadiens.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000704103029",
    spotify: "https://open.spotify.com/episode/2VlT6K8cFJA60ufOKnURDc",
  },
  {
    n: "S3 · E18",
    title: "Partir en Afrique × Afrique du Sud",
    excerpt: "Angèle Sélémani, Rousslane Bahadori et Lidy Tuttle Pioche clôturent la saison depuis Le Cap.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000705950763",
    spotify: "https://open.spotify.com/episode/5YZmzJkLHTxVREM1zGpjG1",
  },
];

function SectionHeader({
  eyebrow,
  title,
  place,
  period,
  intro,
}: {
  eyebrow: string;
  title: string;
  place: string;
  period: string;
  intro: string;
}) {
  return (
    <header className="border-t border-border pt-12">
      <p className="eyebrow">{eyebrow}</p>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-serif text-4xl leading-tight sm:text-5xl">{title}</h2>
        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
          {period}
        </p>
      </div>
      <p className="mt-2 text-sm italic text-muted-foreground">{place}</p>
      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-foreground/80">
        {intro}
      </p>
    </header>
  );
}

function Portfolio() {
  const articles = citoyens.filter((a) => a.section === "Articles");
  const dossiers = citoyens.filter((a) => a.section === "Dossiers");

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      <header className="max-w-3xl">
        <p className="eyebrow">Portfolio</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          Mes réalisations, <em className="text-muted-foreground">par ordre chronologique</em>.
        </h1>
        <p className="mt-6 text-muted-foreground">
          Du datajournalisme au Parisien aux voix du podcast Abroad — une sélection organisée expérience par expérience.
        </p>
      </header>

      {/* ------- LE PARISIEN ------- */}
      <div className="mt-20">
        <SectionHeader
          eyebrow="01 — Stage datajournalisme"
          title="Le Parisien"
          place="Rédaction data — Paris"
          period="En cours"
          intro="Datajournaliste stagiaire au Parisien : enquêtes, cartographies et visualisations pour la rédaction data."
        />

        <div className="mt-10 border-y-4 border-double border-foreground bg-secondary/30 p-8 sm:p-12">
          <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
                Édition spéciale · Auteur
              </p>
              <h3 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
                Retrouvez l’ensemble de mes articles
              </h3>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-foreground/80">
                Toutes mes publications sont regroupées sur la page auteur du Parisien : enquêtes, datavisualisations et papiers du jour.
              </p>
            </div>
            <a
              href={parisien[0].href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 border-b border-foreground pb-1 text-xs uppercase tracking-[0.2em] transition-opacity hover:opacity-70"
            >
              Lire sur leparisien.fr →
            </a>
          </div>
        </div>
      </div>

      {/* ------- CHRONIQUE 2027 ------- */}
      <div className="mt-24">
        <SectionHeader
          eyebrow="02 — Contributeur vidéo"
          title="Chronique 2027"
          place="Sciences Po TV"
          period="Sept. 2025 — Aujourd’hui"
          intro="Capsules vidéo publiées sur Instagram autour des élections municipales de 2026."
        />

        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          {chronique2027.map((v) => (
            <article key={v.reelId} className="flex flex-col gap-4">
              <div className="relative w-full overflow-hidden border border-border bg-black" style={{ aspectRatio: "9 / 16", maxHeight: "80vh" }}>
                <iframe
                  src={`https://www.instagram.com/reel/${v.reelId}/embed`}
                  className="absolute inset-0 h-full w-full"
                  frameBorder={0}
                  scrolling="no"
                  allowTransparency
                  allow="encrypted-media"
                  title={v.title}
                />
              </div>
              <div>
                <h3 className="font-serif text-2xl leading-snug">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {v.excerpt}
                </p>
                <a
                  href={v.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block border-b border-foreground pb-0.5 text-xs uppercase tracking-[0.2em] hover:opacity-70"
                >
                  Voir sur Instagram →
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* ------- CITOYENS.COM ------- */}
      <div className="mt-24">
        <SectionHeader
          eyebrow="03 — Stage PQR"
          title="Citoyens.com"
          place="Nogent-sur-Marne"
          period="Juin — Juillet 2025"
          intro="Une quinzaine de reportages dans le Val-de-Marne et en Seine-Saint-Denis : santé, initiatives, culture, mobilités."
        />

        <div className="mt-10">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
            Articles
          </p>
          <ul className="mt-4 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <li key={a.href}>
                <a
                  href={a.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col justify-between bg-background p-6 transition-colors hover:bg-secondary"
                >
                  <div>
                    <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                      <span>{a.date}</span>
                      <span className="rounded-full border border-border px-2 py-0.5">
                        {a.access}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-xl leading-snug group-hover:underline">
                      {a.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {a.excerpt}
                    </p>
                  </div>
                  <p className="mt-6 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                    Lire sur 94.citoyens.com →
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
            Dossiers co-écrits
          </p>
          <ul className="mt-4 grid gap-px bg-border sm:grid-cols-2">
            {dossiers.map((a) => (
              <li key={a.href}>
                <a
                  href={a.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col justify-between bg-background p-6 transition-colors hover:bg-secondary"
                >
                  <div>
                    <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                      <span>{a.date}</span>
                      <span className="rounded-full border border-border px-2 py-0.5">
                        {a.access}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-xl leading-snug group-hover:underline">
                      {a.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {a.excerpt}
                    </p>
                    {a.coauthor && (
                      <p className="mt-3 text-xs italic text-muted-foreground">
                        Co-écrit avec {a.coauthor}
                      </p>
                    )}
                  </div>
                  <p className="mt-6 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                    Lire le dossier →
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ------- ABROAD ------- */}
      <div className="mt-24">
        <SectionHeader
          eyebrow="04 — Producteur podcast"
          title="Abroad — Saison 3"
          place="Radio Germaine"
          period="Sept. 2024 — Mai 2025"
          intro="18 épisodes préparés et animés autour des trajectoires internationales de la jeunesse étudiante."
        />

        <div className="mt-10 overflow-hidden border border-border">
          <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-6 py-4">
            <div>
              <p className="font-serif text-xl">Playlist</p>
              <p className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                {abroad.length} épisodes · Saison 3
              </p>
            </div>
            <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
              ~ 30 min / épisode
            </span>
          </div>
          <ol>
            {abroad.map((ep, i) => (
              <li
                key={ep.n}
                className={`grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-secondary/50 sm:gap-6 ${
                  i !== abroad.length - 1 ? "border-b border-border" : ""
                }`}
              >
                <a
                  href={ep.apple}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground transition-colors hover:bg-foreground hover:text-background"
                  aria-label={`Écouter ${ep.title} sur Apple Podcasts`}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </a>
                <div className="min-w-0">
                  <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                    {ep.n}
                  </p>
                  <a
                    href={ep.apple}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block font-serif text-lg leading-snug hover:underline"
                  >
                    {ep.title}
                  </a>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {ep.excerpt}
                  </p>
                </div>
                <div className="hidden shrink-0 flex-col items-end gap-1 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground sm:flex">
                  <span>~ 30 min</span>
                  <a
                    href={ep.spotify}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-b border-muted-foreground hover:border-foreground hover:text-foreground"
                  >
                    Spotify
                  </a>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
