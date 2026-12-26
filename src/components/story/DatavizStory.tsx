import { useRef, type ReactNode } from "react";
import { DatavizIntro, DatavizProjectBlock, type DatavizProject } from "@/components/DatavizParts";
import { AdmissionsChart } from "@/components/story/AdmissionsChart";
import { SplitWords } from "@/components/story/SplitWords";
import { StoryPageLink } from "@/components/story/StoryLink";
import { StoryScreen } from "@/components/story/StoryScreen";
import { useInView, usePinProgress } from "@/hooks/use-story";
import type { Phase } from "@/lib/story-progress";

/* Chapitre « dataviz » du récit : en-tête existant, graphique des admis en DUT/BUT épinglé
   (nuage de points → valeurs réelles → courbes), puis le premier projet. */

// Dots reach their values, then the lines draw; a long pause to read before the project fades in.
const PHASES: Phase[] = [
  [0, 0.25],
  [0.25, 0.5],
  [0.75, 0.92],
];
const splitTitle = (children: ReactNode) => <SplitWords>{children}</SplitWords>;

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
          <AdmissionsChart />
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
