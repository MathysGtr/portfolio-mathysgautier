import { useEffect, useRef, useState, type MouseEvent } from "react";
import { User, type LucideIcon } from "lucide-react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { navItems } from "@/components/nav-items";
import { STORY_CHAPTERS, type StoryChapterId } from "@/components/story/StoryChapter";

const FIRST = STORY_CHAPTERS[0].id;

function iconFor(path: string): LucideIcon {
  const item = navItems.find((entry) => entry.to === path);
  if (!item) throw new Error(`Icône de navigation absente : ${path}`);
  return item.icon;
}

const CHAPTER_ICONS: Record<StoryChapterId, LucideIcon> = {
  ouverture: iconFor("/"),
  profil: User,
  portfolio: iconFor("/portfolio"),
  dataviz: iconFor("/dataviz"),
  parcours: iconFor("/parcours"),
  contact: iconFor("/contact"),
};

function ChapterLink({
  chapter,
  active,
  onGo,
}: {
  chapter: (typeof STORY_CHAPTERS)[number];
  active: boolean;
  onGo: (event: MouseEvent<HTMLAnchorElement>, id: StoryChapterId) => void;
}) {
  const Icon = CHAPTER_ICONS[chapter.id];
  return (
    <a
      href={`#${chapter.id}`}
      aria-label={chapter.label}
      aria-current={active ? "location" : undefined}
      onClick={(event) => onGo(event, chapter.id)}
      className="chapter-nav-link no-link-underline"
    >
      <Icon aria-hidden="true" />
      <span className="chapter-nav-label">{chapter.label}</span>
    </a>
  );
}

/**
 * Navigation du récit : une icône par chapitre sur un fil qui se remplit avec la lecture
 * (à partir de 768 px), une barre d’icônes et de progression en haut sur mobile. Ni compteur ni numéro.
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
      <div className="chapter-nav-mobile">
        <div className="chapter-nav-mobile-bar">
          <nav aria-label="Navigation principale">
            <ol>
              {STORY_CHAPTERS.map((chapter) => (
                <li key={chapter.id}>
                  <ChapterLink chapter={chapter} active={chapter.id === active} onGo={go} />
                </li>
              ))}
            </ol>
          </nav>
          <div className="chapter-nav-mobile-progress" aria-hidden="true">
            <span style={{ transform: "scaleX(var(--story-progress, 0))" }} />
          </div>
        </div>
      </div>
      <nav aria-label="Navigation principale" className="chapter-nav-desktop">
        <ol>
          <li aria-hidden="true" className="chapter-nav-thread">
            <span style={{ transform: "scaleY(var(--story-progress, 0))" }} />
          </li>
          {STORY_CHAPTERS.map((chapter) => (
            <li key={chapter.id}>
              <ChapterLink chapter={chapter} active={chapter.id === active} onGo={go} />
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
