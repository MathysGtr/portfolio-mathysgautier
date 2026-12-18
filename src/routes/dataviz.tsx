import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { listenDatawrapperResize } from "@/lib/datawrapper-resize";
import { DatavizIntro, DatavizProjectBlock, datavizQueryOptions } from "@/components/DatavizParts";

export const Route = createFileRoute("/dataviz")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Dataviz — Visualisations de données de Mathys Gautier" },
      {
        name: "description",
        content:
          "Une sélection des datavisualisations de Mathys Gautier : des infographies fondées sur des données publiques pour contextualiser et expliquer les phénomènes.",
      },
      { name: "robots", content: "noimageindex" },
      { property: "og:title", content: "Dataviz — Visualisations de données de Mathys Gautier" },

      {
        property: "og:description",
        content:
          "Une sélection des datavisualisations de Mathys Gautier : des infographies fondées sur des données publiques pour contextualiser et expliquer les phénomènes.",
      },
      { property: "og:url", content: "https://mathysgautier.com/dataviz" },
    ],
    links: [{ rel: "canonical", href: "https://mathysgautier.com/dataviz" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Dataviz — Visualisations de données de Mathys Gautier",
          description: "Une sélection des datavisualisations de Mathys Gautier : des infographies fondées sur des données publiques pour contextualiser et expliquer les phénomènes.",
          url: "https://mathysgautier.com/dataviz",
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
              name: "Dataviz",
              item: "https://mathysgautier.com/dataviz",
            },
          ],
        }),
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(datavizQueryOptions),
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-6xl px-6 py-24 text-sm">
      {error instanceof Error ? error.message : "Une erreur est survenue."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-6 py-24 text-sm">Contenu introuvable.</div>
  ),
  component: Dataviz,
});

function Dataviz() {
  const { data: projects } = useSuspenseQuery(datavizQueryOptions);

  useEffect(() => listenDatawrapperResize(), []);

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
        <DatavizIntro />
      </div>

      {projects.map((project, i) => (
        <DatavizProjectBlock key={project.id} project={project} isFirst={i === 0} isLast={i === projects.length - 1} />
      ))}
      <p className="mt-20 text-center text-sm italic text-muted-foreground">
        D’autres visualisations arriveront prochainement…
      </p>
    </section>
  );
}
