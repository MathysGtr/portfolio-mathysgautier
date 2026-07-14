import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/dataviz")({
  head: () => ({
    meta: [
      { title: "Visualisations de données et infographies journalistiques — Mathys Gautier" },
      {
        name: "description",
        content:
          "Datavisualisations et infographies journalistiques : l'algorithme de Parcoursup et ses effets sur l'appariement des bacheliers dans le supérieur.",
      },
      { property: "og:title", content: "Visualisations de données et infographies journalistiques — Mathys Gautier" },
      {
        property: "og:description",
        content:
          "Analyses graphiques : l'algorithme de Parcoursup et l'accès aux formations du supérieur.",
      },
      { property: "og:url", content: "/dataviz" },
    ],
    links: [{ rel: "canonical", href: "/dataviz" }],
  }),
  component: Dataviz,
});

function ToolsRow({ tools }: { tools: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
        Outils utilisés
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {tools.map((name) => (
          <span
            key={name}
            className="inline-flex items-center rounded-full border border-border bg-paper px-3 py-1 text-xs font-medium text-foreground/80 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-copper hover:text-copper"
          >
            {name}
          </span>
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
          Visualisations de <em className="text-copper">données</em> et infographies journalistiques
        </h1>
        <p className="mt-6 text-muted-foreground">
          Une petite sélection des datavisualisations réalisées ! On peut tout
          représenter avec de belles infographies pour mieux contextualiser et
          expliquer des phénomènes ... à condition que les données soient
          publiques et accessibles ! #ViveLOpenData{" "}
        </p>
      </header>

      <div className="mt-16 rounded-3xl border border-border bg-paper p-6 sm:p-10 shadow-[0_10px_40px_-24px_rgba(28,42,63,0.25)]">
        <p className="eyebrow text-copper">PROJET ACADÉMIQUE&nbsp;— MAI 2026</p>
        <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
          L'algorithme de <em className="text-copper">Parcoursup</em> et
          l'appariement des bacheliers.
        </h2>
        <p className="mt-6 max-w-3xl text-muted-foreground whitespace-pre-line">
          L'algorithme de Parcoursup, dont les paramètres sont constamment
          modifiés par des textes de loi, a des effets cruciaux sur
          l'appariement final des bacheliers dans l'enseignement supérieur.
          {"\n"}Ces visualisations montrent qu'en agissant sur le paramètre des
          quotas de filières, on peut modifier clairement l'accès à certaines
          formations : ici, l'accès des bacheliers technologiques aux BUT.
        </p>

        <div className="mt-8">
          <ToolsRow tools={["RStudio", "Datawrapper"]} />
        </div>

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

      <p className="mt-10 text-center text-sm italic text-muted-foreground">
        D’autres visualisations arriveront prochainement…
      </p>
    </section>
  );
}
