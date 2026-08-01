import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dataviz")({
  head: () => ({
    meta: [
      { title: "Visualisations de données — Mathys Gautier" },
      {
        name: "description",
        content:
          "Datavisualisations et infographies journalistiques : l'algorithme de Parcoursup et ses effets sur l'appariement des bacheliers dans le supérieur.",
      },
      { property: "og:title", content: "Visualisations de données — Mathys Gautier" },
      {
        property: "og:description",
        content: "Analyses graphiques : l'algorithme de Parcoursup et l'accès aux formations du supérieur.",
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
      <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">Outils utilisés</span>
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

interface Chart {
  url: string;
  title?: string;
  aria_label?: string;
  ariaLabel?: string;
  height?: number;
  caption?: string;
}

interface DatavizProject {
  id: string;
  title: string;
  publication_type: string | null;
  date_label: string | null;
  description: string | null;
  tools: string[];
  charts: Chart[];
}

function Dataviz() {
  const [projects, setProjects] = useState<DatavizProject[]>([]);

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

  useEffect(() => {
    supabase
      .from("dataviz_projects")
      .select("id,title,publication_type,date_label,description,tools,charts,display_order,created_at")
      .eq("is_published", true)
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (!data) return;
        setProjects(
          data.map((r) => ({
            id: r.id,
            title: r.title,
            publication_type: r.publication_type,
            date_label: r.date_label,
            description: r.description,
            tools: (r.tools ?? []) as string[],
            charts: (Array.isArray(r.charts) ? r.charts : []) as unknown as Chart[],
          })),
        );
      });
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-copper" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-copper" aria-hidden />
        <header className="max-w-3xl px-8 py-14 sm:px-12 sm:py-16">
          <p className="eyebrow text-copper">Dataviz</p>
          <h1 className="mt-6 font-display text-5xl leading-[1.05] sm:text-6xl">
            Visualisations de <em className="text-copper">données</em>
          </h1>
          <p className="mt-6 text-muted-foreground">
            Une petite sélection des datavisualisations réalisées ! On peut tout représenter avec de belles infographies
            pour mieux contextualiser et expliquer des phénomènes ... à condition que les données soient publiques et
            accessibles ! #ViveLOpenData{" "}
          </p>
        </header>
      </div>


      {projects.map((project) => {
        const eyebrow = [project.publication_type?.toUpperCase(), project.date_label]
          .filter(Boolean)
          .join("\u00A0— ");
        return (
          <div
            key={project.id}
            className="mt-16 rounded-3xl border border-border bg-paper p-6 sm:p-10 shadow-[0_10px_40px_-24px_rgba(28,42,63,0.25)]"
          >
            {eyebrow && <p className="eyebrow text-copper">{eyebrow}</p>}
            <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">{project.title}</h2>
            {project.description && (
              <p className="mt-6 max-w-3xl text-muted-foreground whitespace-pre-line">{project.description}</p>
            )}

            {project.tools.length > 0 && (
              <div className="mt-8">
                <ToolsRow tools={project.tools} />
              </div>
            )}

            {project.charts.length > 0 && (
              <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {project.charts.map((chart, i) => (
                  <figure key={`${chart.url}-${i}`} className="rounded-2xl border border-border bg-background p-3">
                    <iframe
                      title={chart.title ?? ""}
                      aria-label={chart.aria_label ?? chart.ariaLabel ?? chart.title ?? ""}
                      src={chart.url}
                      scrolling="no"
                      frameBorder="0"
                      style={{ width: 0, minWidth: "100%", border: "none" }}
                      height={chart.height ?? 420}
                      data-external="1"
                    />
                    {chart.caption && (
                      <figcaption className="mt-2 px-2 text-xs text-muted-foreground">{chart.caption}</figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/*
      // Ancien bloc codé en dur — conservé comme filet de sécurité.
      <div className="mt-16 rounded-3xl border border-border bg-paper p-6 sm:p-10 shadow-[0_10px_40px_-24px_rgba(28,42,63,0.25)]">
        <p className="eyebrow text-copper">PROJET ACADÉMIQUE&nbsp;— MAI 2026</p>
        <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
          L'algorithme de <em className="text-copper">Parcoursup</em> et l'appariement des bacheliers.
        </h2>
        <p className="mt-6 max-w-3xl text-muted-foreground whitespace-pre-line">
          L'algorithme de Parcoursup, dont les paramètres sont constamment modifiés par des textes de loi, a des effets
          cruciaux sur l'appariement final des bacheliers dans l'enseignement supérieur.
          {"\n"}Ces visualisations montrent qu'en agissant sur le paramètre des quotas de filières, on peut modifier
          clairement l'accès à certaines formations : ici, l'accès des bacheliers technologiques aux BUT.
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
          </figure>
        </div>
      </div>
      */}

      <p className="mt-10 text-center text-sm italic text-muted-foreground">
        D’autres visualisations arriveront prochainement…
      </p>
    </section>
  );
}
