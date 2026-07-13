import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/dataviz")({
  head: () => ({
    meta: [
      { title: "Dataviz — Mathys Gautier" },
      {
        name: "description",
        content:
          "Visualisations de données, infographies et analyses graphiques.",
      },
      { property: "og:title", content: "Dataviz — Mathys Gautier" },
      {
        property: "og:description",
        content: "Visualisations de données et infographies.",
      },
    ],
  }),
  component: Dataviz,
});

function Dataviz() {
  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      <header className="max-w-3xl">
        <p className="eyebrow text-copper">Dataviz</p>
        <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
          Visualisations de <em className="text-copper">données</em>.
        </h1>
        <p className="mt-6 text-muted-foreground">
          Infographies, graphiques et analyses visuelles.
        </p>
      </header>
    </section>
  );
}
