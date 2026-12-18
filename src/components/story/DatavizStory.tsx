import { useRef, type CSSProperties, type ReactNode } from "react";
import { DatavizIntro, DatavizProjectBlock, type DatavizProject } from "@/components/DatavizParts";
import { SplitWords } from "@/components/story/SplitWords";
import { StoryPageLink } from "@/components/story/StoryLink";
import { StoryScreen } from "@/components/story/StoryScreen";
import { useInView, usePinProgress } from "@/hooks/use-story";
import { dotLayout, type Dot } from "@/lib/story-dots";
import type { Phase } from "@/lib/story-progress";

/* Chapitre « dataviz » du récit : en-tête existant, composition de points épinglée
   (grille → nuage → barres), puis le premier projet avec ses composants existants. */

const PHASES: Phase[] = [
  [0, 0.3],
  [0.3, 0.6],
  [0.6, 0.85],
];
// Fixed seed: the same dots on the server and in the browser, never Math.random at render.
const DOT_SETS: { size: "l" | "s"; dots: Dot[] }[] = [
  { size: "l", dots: dotLayout(64) },
  { size: "s", dots: dotLayout(40) },
];
const splitTitle = (children: ReactNode) => <SplitWords>{children}</SplitWords>;

/** Purely graphic: no text, no legend, no axis, no figure. */
function DotMorph() {
  return (
    <div className="story-dotmorph" aria-hidden="true">
      <div className="story-dot-glow story-breathe story-ambient" />
      {DOT_SETS.map(({ size, dots }) => (
        <div key={size} className="story-dots" data-size={size}>
          {dots.map((dot, index) => (
            <span
              key={index}
              className="story-dot"
              style={{ "--i": index, "--gx": dot.gx, "--gy": dot.gy, "--sx": dot.sx, "--sy": dot.sy, "--bx": dot.bx, "--by": dot.by } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DatavizStory({ project }: { project: DatavizProject | null }) {
  const root = useRef<HTMLDivElement | null>(null);
  const pin = useRef<HTMLDivElement | null>(null);
  const block = useRef<HTMLDivElement | null>(null);
  usePinProgress(pin, { phases: PHASES, targetRef: root });
  useInView(block);
  return (
    <div ref={root} className="story-dataviz">
      <div className="mx-auto max-w-6xl px-6 pt-[34svh]">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
          <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
          <StoryScreen className="story-head">
            <DatavizIntro as="h2" wrap={splitTitle} />
          </StoryScreen>
        </div>
      </div>
      <div ref={pin} className="story-dataviz-pin">
        <div className="story-pin">
          <DotMorph />
        </div>
      </div>
      {project && (
        <div ref={block} className="story-dataviz-project mx-auto max-w-6xl px-6">
          <DatavizProjectBlock project={project} isFirst />
        </div>
      )}
      <StoryScreen className="story-rise relative mx-auto flex max-w-6xl justify-center px-6 pt-16 pb-24 text-xs text-muted-foreground">
        <StoryPageLink to="/dataviz" />
      </StoryScreen>
    </div>
  );
}
