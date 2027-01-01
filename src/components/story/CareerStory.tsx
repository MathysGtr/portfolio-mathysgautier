import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { ProfileParcoursLink } from "@/components/HomeProfile";
import { ParcoursEntryCard, ParcoursHeader, toEntry, type EntryRow } from "@/components/ParcoursParts";
import { SplitWords } from "@/components/story/SplitWords";
import { StoryScreen } from "@/components/story/StoryScreen";
import { useAnchorProgress, useInViewEach } from "@/hooks/use-story";
import { railPath, type CareerBlocks, type CareerGroup } from "@/lib/story-career";

/* Chapitre « parcours » du récit : l'en-tête existant, puis deux blocs, les formations et les
   expériences. Chaque bloc suit son propre fil, qui se dessine avec la lecture, à toutes les
   largeurs. Les libellés viennent des catégories de la page Parcours. */

const splitTitle = (children: ReactNode) => <SplitWords>{children}</SplitWords>;
const CARDS = ".story-career-list > li";

function CareerBlock({ name, groups }: { name: "experiences" | "formations"; groups: CareerGroup<EntryRow>[] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const geometry = useRef<{ line: SVGPathElement; length: number; height: number } | null>(null);
  const placeHead = (block: HTMLElement, p: number) => {
    const cached = geometry.current;
    if (!cached) return;
    const point = cached.line.getPointAtLength(cached.length * p);
    const x = String(Math.round(point.x * 10) / 10);
    const y = String(Math.round((point.y / 1000) * cached.height));
    if (block.style.getPropertyValue("--hx") !== x) block.style.setProperty("--hx", x);
    if (block.style.getPropertyValue("--hy") !== y) block.style.setProperty("--hy", y);
  };
  const count = groups.reduce((total, group) => total + group.rows.length, 0);
  const d = useMemo(() => railPath(Math.max(4, count * 2)), [count]);
  useAnchorProgress(ref, 0.6, placeHead);

  // --t: where each card's point sits along the block, the share of the thread drawn when it is reached.
  useLayoutEffect(() => {
    const block = ref.current;
    if (!block) return;
    const line = block.querySelector<SVGPathElement>(".story-career-line");
    const length = line?.getTotalLength() ?? 0;
    const measure = () => {
      const height = block.offsetHeight || 1;
      geometry.current = line ? { line, length, height } : null;
      block.querySelectorAll<HTMLElement>(CARDS).forEach((card) => {
        const list = card.offsetParent as HTMLElement | null;
        const dot = card.firstElementChild as HTMLElement | null;
        const top = (list?.offsetTop ?? 0) + card.offsetTop + (dot ? dot.offsetTop + dot.offsetHeight / 2 : 0);
        const next = (top / height).toFixed(4);
        if (card.style.getPropertyValue("--t") !== next) card.style.setProperty("--t", next);
      });
      placeHead(block, Number(block.style.getPropertyValue("--p")) || 0);
    };
    measure();
    window.addEventListener("resize", measure);
    if (typeof ResizeObserver === "undefined") return () => window.removeEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    observer.observe(block);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      geometry.current = null;
    };
  }, [groups, d]);

  return (
    <div ref={ref} className="story-career-block" data-block={name}>
      <div className="story-career-thread" aria-hidden="true">
        <svg className="story-career-rail" viewBox="0 0 16 1000" preserveAspectRatio="none" focusable="false">
          <path className="story-career-track" d={d} />
          <path className="story-career-line" pathLength={1} d={d} />
        </svg>
        <span className="story-career-head">
          <span className="story-ping" />
        </span>
      </div>
      {groups.map((group) => (
        <div key={group.slug} className="story-career-group">
          <h3 className="story-career-title ml-1 pl-7 font-serif text-3xl leading-tight sm:ml-3 sm:pl-10">
            <SplitWords>{group.label}</SplitWords>
          </h3>
          <ol className="story-career-list relative mt-8 ml-1 space-y-8 pl-7 sm:ml-3 sm:pl-10">
            {group.rows.map((row) => (
              <ParcoursEntryCard key={row.id} entry={toEntry(row)} showPlace />
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

function CareerBlocksView({ career }: { career: CareerBlocks<EntryRow> }) {
  const root = useRef<HTMLDivElement | null>(null);
  const formations = useMemo(() => (career.formations ? [career.formations] : []), [career.formations]);
  useInViewEach(root, `${CARDS}, .story-career-title`);

  // The card crossing the middle of the screen is marked: its point pulses.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(CARDS));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          cards.forEach((card) => card.toggleAttribute("data-active", card === entry.target));
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    cards.forEach((card) => io.observe(card));
    return () => io.disconnect();
  }, [career]);

  return (
    <div ref={root} className="story-career mt-16">
      {formations.length > 0 && <CareerBlock name="formations" groups={formations} />}
      {career.experiences.length > 0 && formations.length > 0 && (
        <StoryScreen className="story-career-gap">
          <span className="story-rule story-career-rule" aria-hidden="true" />
        </StoryScreen>
      )}
      {career.experiences.length > 0 && <CareerBlock name="experiences" groups={career.experiences} />}
    </div>
  );
}

export function CareerStory({ career }: { career: CareerBlocks<EntryRow> }) {
  return (
    <div className="mx-auto max-w-5xl px-6 pt-[34svh] pb-16 sm:pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-ocean" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-ocean" aria-hidden />
        <StoryScreen className="story-head">
          <ParcoursHeader as="h2" wrap={splitTitle} />
        </StoryScreen>
      </div>
      {(career.experiences.length > 0 || career.formations) && <CareerBlocksView career={career} />}
      <StoryScreen className="story-rise mt-16 flex justify-center text-sm">
        <ProfileParcoursLink />
      </StoryScreen>
    </div>
  );
}
