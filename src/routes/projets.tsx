import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { InstagramEmbed } from "@/components/InstagramEmbed";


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
      { property: "og:url", content: "/projets" },
    ],
    links: [{ rel: "canonical", href: "/projets" }],
  }),
  component: Projets,
});

function Projets() {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-copper" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-copper" aria-hidden />
        <header className="max-w-3xl px-8 py-14 sm:px-12 sm:py-16">
          <p className="eyebrow text-copper">L’envers du décor</p>
          <h1 className="mt-6 font-display text-5xl leading-[1.05] sm:text-6xl">
            Projets, <em className="text-copper">brouillons</em> &amp; ratures
          </h1>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground">
            Sont rassemblées ici mes productions réalisées en dehors des
            rédactions&nbsp;: exercices de cours, expérimentations et projets plus
            personnels — jamais publiés dans un média — mais assez révélatrices de
            mon ambition et de mon approche !
          </p>
        </header>
      </div>


      <div className="mt-16 border-t border-border pt-16">
        <p className="eyebrow">Bientôt en ligne</p>
        <h2 className="mt-4 max-w-xl font-serif text-3xl leading-snug">
          La sélection est en cours de préparation.
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Revenez prochainement : cette page accueillera petit à petit mes
          projets universitaires et mes tentatives encore inabouties.
        </p>
      </div>
    </section>
  );
}
