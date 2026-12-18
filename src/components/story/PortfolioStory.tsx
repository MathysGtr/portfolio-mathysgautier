import { useRef, type CSSProperties, type ReactNode } from "react";
import { ArticleCard, type Article } from "@/components/ArticleCard";
import { PortfolioIntro, PortfolioWelcomed } from "@/components/PortfolioCover";
import { PortfolioLink } from "@/components/PortfolioLink";
import { SplitWords } from "@/components/story/SplitWords";
import { StoryScreen } from "@/components/story/StoryScreen";
import { useInViewEach, useStackProgress } from "@/hooks/use-story";

/* Chapitre « portfolio » du récit : la couverture existante, cinq fiches ArticleCard
   empilées, puis le lien existant vers le portfolio. Aucun texte n'est écrit ici. */

const splitTitle = (children: ReactNode) => <SplitWords>{children}</SplitWords>;

/** Sticky stack of the existing article cards; each card's own top edge is its visible strip. */
function DossierStack({ articles }: { articles: Article[] }) {
  const ref = useRef<HTMLOListElement | null>(null);
  useInViewEach(ref, ".story-card");
  useStackProgress(ref, ".story-card");
  return (
    <ol ref={ref} className="story-stack">
      {articles.map((article, index) => (
        <li key={article.id ?? article.href} className="story-card" style={{ "--i": index, "--n": articles.length } as CSSProperties}>
          <ArticleCard a={article} />
        </li>
      ))}
    </ol>
  );
}

export function PortfolioStory({ articles }: { articles: Article[] }) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
        <StoryScreen className="story-cover grid gap-10 px-8 py-16 sm:px-12 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <PortfolioIntro as="h2" wrap={splitTitle} />
          <PortfolioWelcomed basePath="/portfolio" />
        </StoryScreen>
      </div>
      {articles.length > 0 && <DossierStack articles={articles} />}
      <StoryScreen className="story-rise mt-16 flex justify-center text-xs text-muted-foreground">
        <PortfolioLink className="story-loop-link" />
      </StoryScreen>
    </div>
  );
}
