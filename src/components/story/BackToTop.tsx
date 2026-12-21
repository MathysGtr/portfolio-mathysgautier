import { useEffect, useRef } from "react";
import { ArrowUp } from "lucide-react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { CONSENT_EVENT } from "@/lib/consent";
import { STORY_CHAPTERS } from "@/components/story/StoryChapter";

const COOKIE_PANEL = '[role="dialog"][aria-label="Préférences de cookies"] > div';

/**
 * Bouton « remonter » du récit : absent en haut de page, il apparaît après 80 % d'un écran
 * de défilement. Son état est un attribut écrit dans la boucle de défilement partagée.
 */
export function BackToTop() {
  const ref = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const button = ref.current;
    if (!button) return;
    let frame = 0;
    let observed: Element | null = null;
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => lift());

    // Bandeau de cookies affiché sous le bouton : celui-ci se place juste au-dessus.
    function lift() {
      const panel = document.querySelector(COOKIE_PANEL);
      if (panel !== observed) {
        if (observed) resize?.unobserve(observed);
        if (panel) resize?.observe(panel);
        observed = panel;
      }
      const box = panel?.getBoundingClientRect();
      const left = window.innerWidth - 20 - button!.offsetWidth;
      if (box && box.right > left - 8) button!.style.setProperty("--cookie-lift", `${Math.round(window.innerHeight - box.top + 12)}px`);
      else button!.style.removeProperty("--cookie-lift");
    }
    const liftSoon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(lift);
      });
    };
    const toggle = () => {
      const visible = window.scrollY > window.innerHeight * 0.8;
      if ((button.dataset["visible"] === "true") === visible) return;
      button.dataset["visible"] = String(visible);
      if (visible) lift();
    };

    toggle();
    liftSoon();
    const unsubscribe = subscribeScroll(toggle);
    window.addEventListener(CONSENT_EVENT, liftSoon);
    window.addEventListener("resize", liftSoon);
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener(CONSENT_EVENT, liftSoon);
      window.removeEventListener("resize", liftSoon);
    };
  }, []);

  const toTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    const start = document.getElementById(STORY_CHAPTERS[0].id);
    if (!start) return;
    if (!start.hasAttribute("tabindex")) start.setAttribute("tabindex", "-1");
    start.focus({ preventScroll: true });
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={toTop}
      aria-label="Remonter en haut de la page"
      data-text-exempt=""
      data-visible="false"
      className="back-to-top glass flex h-11 w-11 items-center justify-center rounded-full text-foreground hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
