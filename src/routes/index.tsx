import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { HomeEditorial, homeEditorialQueryOptions } from "@/components/HomeEditorial";
import { BackToTop } from "@/components/story/BackToTop";
import { ChapterNav } from "@/components/story/ChapterNav";
import { CareerStory } from "@/components/story/CareerStory";
import { ContactStory } from "@/components/story/ContactStory";
import { DatavizStory } from "@/components/story/DatavizStory";
import { PortfolioStory } from "@/components/story/PortfolioStory";
import { ProfileStory } from "@/components/story/ProfileStory";
import { STORY_CHAPTERS, StoryChapter } from "@/components/story/StoryChapter";
import { listenDatawrapperResize } from "@/lib/datawrapper-resize";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/home-meta";
import { recitChaptersQueryOptions } from "@/lib/recit-queries";
import { usePointerLens } from "@/hooks/use-pointer-lens";

// Vue « Scrollytelling » : même contenu que le site, lu d'un seul trait. Les métadonnées sont
// celles de l'accueil, dont cette page est une autre présentation (canonique vers « / »).
export const Route = createFileRoute("/")({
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
    ],
    links: [{ rel: "canonical", href: "https://mathysgautier.com/" }],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(homeEditorialQueryOptions),
      context.queryClient.ensureQueryData(recitChaptersQueryOptions),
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
  const { data: chapters } = useSuspenseQuery(recitChaptersQueryOptions);
  const lens = useRef<HTMLDivElement | null>(null);
  usePointerLens(lens);
  useEffect(() => listenDatawrapperResize(), []);

  const [ouverture, profil, portfolio, dataviz, parcoursChapter, contact] = STORY_CHAPTERS;

  return (
    <div className="story-root">
      <div ref={lens} className="story-lens" aria-hidden="true" />
      <ChapterNav />
      <BackToTop />

      <StoryChapter id={ouverture.id} index={0} label={ouverture.label}>
        {/* Le seul h1 de la page est celui du profil : ce titre reste un paragraphe ici. */}
        <HomeEditorial titleAs="p" />
      </StoryChapter>

      <StoryChapter id={profil.id} index={1} label={profil.label} fadeOut>
        <ProfileStory />
      </StoryChapter>

      <StoryChapter id={portfolio.id} index={2} label={portfolio.label}>
        <PortfolioStory articles={chapters.articles} />
      </StoryChapter>

      <StoryChapter id={dataviz.id} index={3} label={dataviz.label} tone="night">
        <DatavizStory project={chapters.project} />
      </StoryChapter>

      <StoryChapter id={parcoursChapter.id} index={4} label={parcoursChapter.label}>
        <CareerStory career={chapters.career} />
      </StoryChapter>

      <StoryChapter id={contact.id} index={5} label={contact.label}>
        <ContactStory />
      </StoryChapter>
    </div>
  );
}
