import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { ProfileParcoursLink } from "@/components/HomeProfile";
import { ParcoursEntryCard, ParcoursHeader, toEntry, type EntryRow } from "@/components/ParcoursParts";
import { SplitWords } from "@/components/story/SplitWords";
import { StoryScreen } from "@/components/story/StoryScreen";
import { useCenterProgress, useInViewEach } from "@/hooks/use-story";
import { careerCurve } from "@/lib/story-timeline";

/* Chapitre « parcours » du récit : l'en-tête existant, puis les six entrées (ParcoursEntryCard)
   le long d'une courbe sans texte. L'année ne sert qu'à placer les points. */

const splitTitle = (children: ReactNode) => <SplitWords>{children}</SplitWords>;
const CURVE = { width: 100, height: 140 };
// Mobile rail: a gently waving vertical line, stretched to the height of the list.
const RAIL = `M8 0${Array.from({ length: 8 }, (_, index) => ` C${index % 2 ? 3 : 13} ${index * 125 + 42} ${index % 2 ? 3 : 13} ${index * 125 + 83} 8 ${(index + 1) * 125}`).join("")}`;

function CareerLine({ timeline }: { timeline: { row: EntryRow; year: number }[] }) {
  const root = useRef<HTMLDivElement | null>(null);
  const curve = useMemo(() => careerCurve(timeline.map((item) => item.year), CURVE.width, CURVE.height), [timeline]);
  useCenterProgress(root);
  useInViewEach(root, ".story-career-list > li");

  // --len: the real length of each line, for stroke-dasharray / stroke-dashoffset.
  useLayoutEffect(() => {
    root.current?.querySelectorAll<SVGPathElement>("path[data-measure]").forEach((path) => {
      const length = path.getTotalLength();
      if (length > 0) path.ownerSVGElement?.style.setProperty("--len", String(Math.ceil(length)));
    });
  }, [curve.d]);

  // The entry crossing the middle of the screen is marked on its card and on its point.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".story-career-list > li"));
    const dots = Array.from(el.querySelectorAll<SVGElement>(".story-career-dot"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const active = cards.indexOf(entry.target as HTMLElement);
          cards.forEach((card, index) => card.toggleAttribute("data-active", index === active));
          dots.forEach((dot, index) => dot.toggleAttribute("data-active", index === active));
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    cards.forEach((card) => io.observe(card));
    el.setAttribute("data-ready", "true");
    return () => io.disconnect();
  }, [timeline]);

  return (
    <div ref={root} className="story-career mt-12 lg:grid lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
      <div className="story-career-curve" aria-hidden="true">
        <svg className="story-career-svg" viewBox={`0 0 ${CURVE.width} ${CURVE.height}`} focusable="false">
          <path className="career-track" d={curve.d} />
          <path className="story-career-line" data-measure d={curve.d} />
          {curve.points.map((point, index) => (
            <g key={index} className="story-career-dot" style={{ "--t": Math.round(point.t * 900) / 1000 } as CSSProperties}>
              <circle className="career-ring" cx={point.x} cy={point.y} r={2.6} />
              <circle className="career-core" cx={point.x} cy={point.y} r={1.3} />
            </g>
          ))}
          <circle className="career-halo" r={3.5} style={{ offsetPath: `path("${curve.d}")` }} />
          <g className="career-head" style={{ offsetPath: `path("${curve.d}")` }}>
            <circle className="story-ping" r={2} />
            <circle className="career-core" r={1.1} />
          </g>
        </svg>
      </div>
      <div className="relative">
        <svg className="story-career-rail" viewBox="0 0 16 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className="story-career-line" data-measure d={RAIL} />
        </svg>
        <ol className="story-career-list relative ml-1 space-y-10 border-l border-ocean/35 pl-7 sm:ml-3 sm:pl-10">
          {timeline.map(({ row }) => (
            <ParcoursEntryCard key={row.id} entry={toEntry(row)} />
          ))}
        </ol>
      </div>
    </div>
  );
}

export function CareerStory({ timeline }: { timeline: { row: EntryRow; year: number }[] }) {
  return (
    <div className="mx-auto max-w-5xl px-6 pt-[34svh] pb-16 sm:pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
        <StoryScreen className="story-head">
          <ParcoursHeader as="h2" wrap={splitTitle} />
        </StoryScreen>
      </div>
      {timeline.length > 0 && <CareerLine timeline={timeline} />}
      <StoryScreen className="story-rise mt-16 flex justify-center text-sm">
        <ProfileParcoursLink />
      </StoryScreen>
    </div>
  );
}
