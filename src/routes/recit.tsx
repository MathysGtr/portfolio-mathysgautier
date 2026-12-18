import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { HomeEditorial, homeEditorialQueryOptions } from "@/components/HomeEditorial";
import { HomeHighlights, highlightsQueryOptions } from "@/components/HomeHighlights";
import { ProfileActions, ProfileEyebrow, ProfileIntro, ProfilePortrait, ProfileStats, ProfileTitle } from "@/components/HomeProfile";
import { PortfolioIntro, PortfolioWelcomed } from "@/components/PortfolioCover";
import { DatavizIntro, DatavizProjectBlock, datavizQueryOptions } from "@/components/DatavizParts";
import { ParcoursEntryCard, ParcoursHeader, parcoursQueryOptions, toEntry } from "@/components/ParcoursParts";
import { ContactIntro, ContactTopics } from "@/components/ContactParts";
import { ChapterNav } from "@/components/story/ChapterNav";
import { STORY_CHAPTERS, StoryChapter } from "@/components/story/StoryChapter";
import { listenDatawrapperResize } from "@/lib/datawrapper-resize";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/home-meta";

// Vue « Scrollytelling » : même contenu que le site, lu d'un seul trait. Les métadonnées sont
// celles de l'accueil, dont cette page est une autre présentation (canonique vers « / »).
export const Route = createFileRoute("/recit")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: HOME_TITLE },
      { name: "description", content: HOME_DESCRIPTION },
      { name: "robots", content: "noimageindex" },
      { property: "og:title", content: HOME_TITLE },
      { property: "og:description", content: HOME_DESCRIPTION },
      { property: "og:url", content: "https://mathysgautier.com/" },
      { property: "og:image", content: "https://mathysgautier.com/og-image.jpg" },
      { name: "twitter:image", content: "https://mathysgautier.com/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://mathysgautier.com/" }],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(homeEditorialQueryOptions),
      context.queryClient.ensureQueryData(highlightsQueryOptions),
      context.queryClient.ensureQueryData(datavizQueryOptions),
      context.queryClient.ensureQueryData(parcoursQueryOptions),
    ]);
  },
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-5xl px-6 py-24 text-sm">
      {error instanceof Error ? error.message : "Une erreur est survenue."}
    </div>
  ),
  notFoundComponent: () => <div className="mx-auto max-w-5xl px-6 py-24 text-sm">Contenu introuvable.</div>,
  component: Recit,
});

function Recit() {
  const { data: projects } = useSuspenseQuery(datavizQueryOptions);
  const { data: parcours } = useSuspenseQuery(parcoursQueryOptions);
  useEffect(() => listenDatawrapperResize(), []);

  const [ouverture, profil, aLaUne, portfolio, dataviz, parcoursChapter, contact] = STORY_CHAPTERS;

  return (
    <div className="story-root">
      <ChapterNav />

      <StoryChapter id={ouverture.id} index={0} label={ouverture.label}>
        {/* Le seul h1 de la page est celui du profil : ce titre reste un paragraphe ici. */}
        <HomeEditorial titleAs="p" />
      </StoryChapter>

      <StoryChapter id={profil.id} index={1} label={profil.label}>
        <div className="story-rise mx-auto grid max-w-6xl gap-16 px-6 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <div className="flex flex-col justify-center">
            <ProfileEyebrow />
            <ProfileTitle />
            <ProfileIntro />
            <ProfileActions />
            <ProfileStats />
          </div>
          <div className="lg:self-center">
            <ProfilePortrait />
          </div>
        </div>
      </StoryChapter>

      <StoryChapter id={aLaUne.id} index={2} label={aLaUne.label}>
        <div className="story-rise mx-auto max-w-6xl px-6 pb-16 sm:pb-24">
          <HomeHighlights />
        </div>
      </StoryChapter>

      <StoryChapter id={portfolio.id} index={3} label={portfolio.label}>
        <div className="story-rise mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
            <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
            <div className="grid gap-10 px-8 py-16 sm:px-12 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
              <PortfolioIntro as="h2" />
              <PortfolioWelcomed basePath="/portfolio" />
            </div>
          </div>
        </div>
      </StoryChapter>

      <StoryChapter id={dataviz.id} index={4} label={dataviz.label}>
        <div className="story-rise mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
            <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
            <DatavizIntro as="h2" />
          </div>
          {projects.map((project, i) => (
            <DatavizProjectBlock key={project.id} project={project} isFirst={i === 0} />
          ))}
        </div>
      </StoryChapter>

      <StoryChapter id={parcoursChapter.id} index={5} label={parcoursChapter.label}>
        <div className="story-rise mx-auto max-w-5xl px-6 py-16 sm:py-24">
          <div className="relative mb-8 overflow-hidden rounded-3xl border border-border bg-background">
            <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
            <ParcoursHeader as="h2" />
          </div>
          <ol className="relative mt-12 ml-1 space-y-10 border-l border-ocean/35 pl-7 sm:ml-3 sm:pl-10">
            {parcours.entries.map((row) => (
              <ParcoursEntryCard key={row.id} entry={toEntry(row)} />
            ))}
          </ol>
        </div>
      </StoryChapter>

      <StoryChapter id={contact.id} index={6} label={contact.label}>
        <div className="story-rise mx-auto max-w-5xl px-6 py-16 sm:py-24">
          <ContactIntro as="h2" />
          <div className="mt-10 max-w-md space-y-4 text-sm leading-relaxed text-muted-foreground">
            <ContactTopics />
          </div>
        </div>
      </StoryChapter>
    </div>
  );
}
