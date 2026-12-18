import { useEffect, useRef, useState, type MouseEvent } from "react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { STORY_CHAPTERS, type StoryChapterId } from "@/components/story/StoryChapter";

const FIRST = STORY_CHAPTERS[0].id;

/**
 * Navigation du récit : un point par chapitre sur un fil qui se remplit avec la lecture
 * (à partir de 768 px), une fine barre de progression en haut sur mobile. Ni compteur ni numéro.
 */
export function ChapterNav() {
  const [active, setActive] = useState<StoryChapterId>(FIRST);
  const root = useRef<HTMLDivElement>(null);
  const settled = useRef(false);

  // Progression globale : une variable CSS écrite dans la boucle de défilement partagée.
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const write = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      element.style.setProperty("--story-progress", progress.toFixed(4));
    };
    write();
    return subscribeScroll(write);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    // Two chapters can touch the middle band at once: the one holding the very middle wins,
    // and when one of them leaves, the other is active again.
    const inBand = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target);
          else inBand.delete(entry.target);
        }
        const middle = window.innerHeight / 2;
        let current: Element | undefined;
        for (const chapter of STORY_CHAPTERS) {
          const section = document.getElementById(chapter.id);
          if (!section || !inBand.has(section)) continue;
          if (!current || section.getBoundingClientRect().top <= middle) current = section;
        }
        if (current) setActive(current.id as StoryChapterId);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    for (const chapter of STORY_CHAPTERS) {
      const section = document.getElementById(chapter.id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  // L'ancre suit le chapitre lu. La méthode du prototype évite de relancer le routeur,
  // qui ferait défiler la page vers l'ancre.
  useEffect(() => {
    if (!settled.current) {
      settled.current = true;
      return;
    }
    const url = active === FIRST ? window.location.pathname + window.location.search : `#${active}`;
    History.prototype.replaceState.call(window.history, window.history.state, "", url);
  }, [active]);

  const go = (event: MouseEvent<HTMLAnchorElement>, id: StoryChapterId) => {
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
    const title = section.querySelector<HTMLElement>("h1, h2") ?? section;
    if (!title.hasAttribute("tabindex")) title.setAttribute("tabindex", "-1");
    title.focus({ preventScroll: true });
  };

  return (
    <div ref={root} className="chapter-nav">
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-ocean md:hidden"
        style={{ transform: "scaleX(var(--story-progress, 0))" }}
      />
      <nav aria-label="Navigation principale" className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 md:block">
        <ol className="relative flex flex-col gap-2">
          <li aria-hidden="true" className="absolute top-2.5 bottom-2.5 left-1/2 w-px -translate-x-1/2 bg-border">
            <span className="block h-full w-full origin-top bg-ocean" style={{ transform: "scaleY(var(--story-progress, 0))" }} />
          </li>
          {STORY_CHAPTERS.map((chapter) => {
            const isActive = chapter.id === active;
            return (
              <li key={chapter.id} className="relative">
                <a
                  href={`#${chapter.id}`}
                  aria-current={isActive ? "location" : undefined}
                  onClick={(event) => go(event, chapter.id)}
                  className="group no-link-underline relative flex h-5 w-5 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
                >
                  <span
                    className={`glass pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-full px-3 py-1 text-xs transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${
                      isActive ? "translate-x-0 text-ocean opacity-100" : "translate-x-1.5 text-foreground opacity-0"
                    }`}
                  >
                    {chapter.label}
                  </span>
                  {isActive && <span aria-hidden="true" className="story-ping absolute h-[11px] w-[11px] rounded-full bg-ocean" />}
                  <span
                    aria-hidden="true"
                    className={`relative rounded-full transition-all duration-300 ease-out ${
                      isActive ? "h-[11px] w-[11px] bg-ocean" : "h-[5px] w-[5px] bg-muted-foreground group-hover:bg-foreground"
                    }`}
                  />
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
