import { useRef, type CSSProperties, type ReactNode } from "react";
import {
  ProfileActions,
  ProfileEyebrow,
  ProfileIntro,
  ProfilePortrait,
  ProfileStats,
  ProfileTitle,
} from "@/components/HomeProfile";
import { SplitWords } from "@/components/story/SplitWords";
import { wrapPhrases } from "@/components/story/wrapPhrases";
import { usePointerLens } from "@/hooks/use-pointer-lens";
import { useChapterProgress, useInView, usePinProgress } from "@/hooks/use-story";
import { segmentsAfter } from "@/lib/story-phrases";
import type { Phase } from "@/lib/story-progress";

/* Chapitre « profil » du récit : les pièces de HomeProfile, recomposées en trois écrans.
   Aucun texte n'est écrit ici : les chaînes ci-dessous ne servent qu'à retrouver des
   passages du paragraphe existant, jamais à les afficher. */

const vars = (values: Record<string, number>) => values as CSSProperties;

/** Screen with its own entrance (data-in) and its own --p / --p-in / --p-out. */
function StoryScreen({ className, rootMargin, children }: { className: string; rootMargin?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useInView(ref, rootMargin ? { rootMargin } : {});
  useChapterProgress(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Text-free layer behind the title: dot grid and cross-hair, seen through a round mask. */
function ProfileLens() {
  const ref = useRef<HTMLDivElement | null>(null);
  usePointerLens(ref);
  return <div ref={ref} className="story-lens story-ambient" aria-hidden="true" />;
}

/** Word 0 gets a traced rule, word 2 a drawn cross. Both are graphics without text. */
const decorateTitle = (index: number): ReactNode => {
  if (index === 0) return <i className="story-rule story-title-rule" aria-hidden="true" />;
  if (index === 2) {
    return (
      <svg className="story-title-cross" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M2 14 L98 86" pathLength={1} />
        <path d="M98 14 L2 86" pathLength={1} />
      </svg>
    );
  }
  return null;
};
const splitTitle = (children: ReactNode) => <SplitWords decorate={decorateTitle}>{children}</SplitWords>;

/* Screen B: where the paragraph is cut, and which of its words follow the circles. */
const SEGMENT_ENDS = ["Sciences Po Paris,", "(Université Paris Cité),"];
const HIGHLIGHTS = [
  { find: "sciences sociales (Sciences Po)", k: 1, order: 0 },
  { find: "mathématiques (Université Paris Cité)", k: 2, order: 0 },
  { find: "datajournalisme", k: 3, order: 0 },
  { find: "l’investigation", k: 4, order: 0 },
  { find: "l’OSINT", k: 4, order: 1 },
  { find: "l’analyse de données", k: 4, order: 2 },
] as const;
const HIGHLIGHT_KEYS = HIGHLIGHTS.map((highlight) => highlight.find);
const PIN_PHASES: Phase[] = [
  [0, 0.35],
  [0.35, 0.7],
  [0.7, 0.85],
  [0.85, 1],
];

const renderIntro = (text: string) =>
  wrapPhrases(text, segmentsAfter(text, SEGMENT_ENDS), (segment, at) => (
    <span className="story-bar" style={vars({ "--i": at })}>
      {wrapPhrases(segment, HIGHLIGHT_KEYS, (phrase, index) => {
        const highlight = HIGHLIGHTS[index];
        return (
          <span className="story-hl" data-k={highlight?.k} style={vars({ "--j": highlight?.order ?? 0 })}>
            {phrase}
          </span>
        );
      })}
    </span>
  ));

function ProfilePin() {
  const ref = useRef<HTMLDivElement | null>(null);
  // The bars lift once the stage is almost pinned, so the paragraph is on screen.
  useInView(ref, { rootMargin: "0px 0px -85% 0px" });
  usePinProgress(ref, { phases: PIN_PHASES });
  return (
    <div ref={ref} className="story-profile-pin">
      <div className="story-pin">
        <div className="story-venn story-ambient" aria-hidden="true">
          <span className="story-venn-a" />
          <span className="story-venn-b">
            <span className="story-venn-fill" />
          </span>
        </div>
        <div className="story-profile-intro relative mx-auto flex h-full max-w-6xl items-start px-6 pt-28 lg:items-center lg:pt-0">
          <ProfileIntro render={renderIntro} />
        </div>
      </div>
    </div>
  );
}

export function ProfileStory() {
  return (
    <>
      <StoryScreen className="story-profile-a relative overflow-hidden">
        <ProfileLens />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 py-16 sm:py-24 lg:min-h-svh lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <div className="flex flex-col justify-center">
            <div className="story-rise">
              <ProfileEyebrow />
            </div>
            <ProfileTitle wrap={splitTitle} />
          </div>
          <div className="story-portrait-shift">
            <div className="story-clip story-portrait">
              <div className="story-breathe story-ambient">
                <ProfilePortrait />
              </div>
            </div>
          </div>
        </div>
      </StoryScreen>

      <ProfilePin />

      <StoryScreen className="story-profile-c mx-auto max-w-6xl px-6 pt-8 pb-16 sm:pb-24">
        <div className="story-rise story-actions max-w-2xl">
          <ProfileActions />
        </div>
        <div className="story-stats relative flow-root max-w-2xl">
          <span className="story-rule story-stats-rule" aria-hidden="true" />
          <ProfileStats />
        </div>
      </StoryScreen>
    </>
  );
}
