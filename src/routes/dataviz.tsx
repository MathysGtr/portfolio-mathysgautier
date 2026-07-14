import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/dataviz")({
  head: () => ({
    meta: [
      { title: "Dataviz — Mathys Gautier" },
      {
        name: "description",
        content:
          "Visualisations de données autour de l'algorithme de Parcoursup et de ses effets sur l'appariement des bacheliers.",
      },
      { property: "og:title", content: "Dataviz — Mathys Gautier" },
      {
        property: "og:description",
        content:
          "Analyses graphiques : l'algorithme de Parcoursup et l'accès aux formations du supérieur.",
      },
    ],
  }),
  component: Dataviz,
});

const processingTools = [
  {
    name: "R",
    logo: "https://www.r-project.org/logo/Rlogo.png",
  },
  {
    name: "Python",
    logo: "https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg",
  },
  {
    name: "Excel",
    logo: "https://upload.wikimedia.org/wikipedia/commons/e/e3/Microsoft_Office_Excel_%282019%E2%80%932025%29.svg",
  },
];

const vizTools = [
  {
    name: "Datawrapper",
    logo: "https://app.datawrapper.de/favicon.ico",
  },
];

function ToolGroup({
  label,
  tools,
}: {
  label: string;
  tools: { name: string; logo: string }[];
}) {
  return (
    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center gap-3">
        {tools.map((tool) => (
          <div key={tool.name} className="group relative" title={tool.name}>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-paper p-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-16px_rgba(28,42,63,0.35)]">
              <img
                src={tool.logo}
                alt={tool.name}
                className="max-h-full max-w-full object-contain"
                loading="lazy"
              />
            </div>
            <span className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-xs font-medium text-paper opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
              {tool.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Dataviz() {
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const data = e.data as { [key: string]: unknown };
      if (data && typeof data === "object" && "datawrapper-height" in data) {
        const heights = data["datawrapper-height"] as Record<string, number>;
        const iframes = document.querySelectorAll("iframe");
        for (const id in heights) {
          iframes.forEach((frame) => {
            if (frame.contentWindow === e.source) {
              frame.style.height = `${heights[id]}px`;
            }
          });
        }
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      <header className="max-w-3xl">
        <p className="eyebrow text-copper">Dataviz</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          Visualisations de <em className="text-copper">données</em>.
        </h1>
        <p className="mt-6 text-muted-foreground">
          Deux visualisations issues d'un projet académique sur l'algorithme de
          Parcoursup et ses effets sur l'appariement des bacheliers.
        </p>

        <div className="mt-8 flex flex-col flex-wrap gap-4">
          <ToolGroup label="Traitement des données avec" tools={processingTools} />
          <ToolGroup label="Visualisation avec" tools={vizTools} />
        </div>
      </header>

      <div className="mt-16 rounded-3xl border border-border bg-paper p-6 sm:p-10 shadow-[0_10px_40px_-24px_rgba(28,42,63,0.25)]">
        <p className="eyebrow text-copper">Projet académique</p>
        <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
          L'algorithme de <em className="text-copper">Parcoursup</em> et
          l'appariement des bacheliers.
        </h2>
        <p className="mt-6 max-w-3xl text-muted-foreground">
          L'algorithme de Parcoursup, dont les paramètres sont constamment
          modifiés par des textes de loi, a des effets cruciaux sur
          l'appariement final des bacheliers dans l'enseignement supérieur. Ces
          visualisations montrent qu'en agissant sur le paramètre des quotas de
          filières, on peut modifier clairement l'accès à certaines formations
          — ici, l'accès des bacheliers technologiques aux BUT.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <figure className="rounded-2xl border border-border bg-background p-3">
            <iframe
              title="Répartition des admis en DUT/BUT « Service », par filière"
              aria-label="Line chart"
              id="datawrapper-chart-TLURu"
              src="https://datawrapper.dwcdn.net/TLURu/2/"
              scrolling="no"
              frameBorder="0"
              style={{ width: 0, minWidth: "100%", border: "none" }}
              height={420}
              data-external="1"
            />
            <figcaption className="mt-3 text-xs text-muted-foreground">
              Admis en DUT/BUT « Service », par filière de baccalauréat.
            </figcaption>
          </figure>

          <figure className="rounded-2xl border border-border bg-background p-3">
            <iframe
              title="Répartition des admis en DUT/BUT « Production », par filière"
              aria-label="Lignes"
              id="datawrapper-chart-FrauA"
              src="https://datawrapper.dwcdn.net/FrauA/2/"
              scrolling="no"
              frameBorder="0"
              style={{ width: 0, minWidth: "100%", border: "none" }}
              height={420}
              data-external="1"
            />
            <figcaption className="mt-3 text-xs text-muted-foreground">
              Admis en DUT/BUT « Production », par filière de baccalauréat.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
