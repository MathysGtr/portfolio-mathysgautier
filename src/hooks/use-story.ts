import { useEffect, useLayoutEffect, type RefObject } from "react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { chapterProgress, isFarAway, pinProgress, type Phase } from "@/lib/story-progress";

type ElementRef = RefObject<HTMLElement | null>;
const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * Marks the element data-in="true" when it enters the screen. The hidden state
 * data-in="false" is only set before paint on elements already off screen, so
 * without JavaScript, or before hydration, everything stays visible.
 */
export function useInView(
  ref: ElementRef,
  { rootMargin = "0px 0px -12% 0px", once = true }: { rootMargin?: string; once?: boolean } = {},
) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offScreen = rect.top >= window.innerHeight || rect.bottom <= 0;
    el.setAttribute("data-in", offScreen ? "false" : "true");
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.setAttribute("data-in", "true");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.setAttribute("data-in", "true");
            if (once) io.disconnect();
          } else if (!once) {
            el.setAttribute("data-in", "false");
          }
        }
      },
      { rootMargin, threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, once]);
}

/** Runs `write` in the shared scroll frame; with reduced motion, applies `settle` once instead. */
function useScrollVars(
  ref: ElementRef,
  enabled: boolean,
  write: (el: HTMLElement) => void,
  settle: (el: HTMLElement) => void,
  key: string,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const motion = window.matchMedia(REDUCED);
    let unsubscribe: (() => void) | undefined;
    const start = () => {
      unsubscribe?.();
      unsubscribe = undefined;
      if (motion.matches) {
        settle(el);
        return;
      }
      write(el);
      unsubscribe = subscribeScroll(() => write(el));
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      unsubscribe?.();
      motion.removeEventListener("change", start);
    };
    // write/settle only depend on `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, enabled, key]);
}

const setVar = (el: HTMLElement, name: string, value: number) => {
  const next = String(value);
  if (el.style.getPropertyValue(name) !== next) el.style.setProperty(name, next);
};

/**
 * Writes --p (0→1 while the chapter crosses the screen), --p-in (0→1 while it
 * enters) and --p-out (0→1 while it leaves). Reduced motion: the chapter is
 * settled in place (entered, not leaving).
 */
export function useChapterProgress(ref: ElementRef, { enabled = true }: { enabled?: boolean } = {}) {
  useScrollVars(
    ref,
    enabled,
    (el) => {
      const rect = el.getBoundingClientRect();
      const viewport = window.innerHeight;
      if (isFarAway(rect.top, rect.height, viewport)) return;
      const { p, pIn, pOut } = chapterProgress(rect.top, rect.height, viewport);
      setVar(el, "--p", p);
      setVar(el, "--p-in", pIn);
      setVar(el, "--p-out", pOut);
    },
    (el) => {
      setVar(el, "--p", 1);
      setVar(el, "--p-in", 1);
      setVar(el, "--p-out", 0);
    },
    "chapter",
  );
}

/** For a pinned container (N × 100svh): writes --p and one smoothed --k1…--kn per phase. */
export function usePinProgress(
  ref: ElementRef,
  { phases = [], enabled = true }: { phases?: Phase[]; enabled?: boolean } = {},
) {
  const key = JSON.stringify(phases);
  useScrollVars(
    ref,
    enabled,
    (el) => {
      const rect = el.getBoundingClientRect();
      const viewport = window.innerHeight;
      if (isFarAway(rect.top, rect.height, viewport)) return;
      const { p, k } = pinProgress(rect.top, rect.height, viewport, phases);
      setVar(el, "--p", p);
      k.forEach((value, index) => setVar(el, `--k${index + 1}`, value));
    },
    (el) => {
      setVar(el, "--p", 1);
      phases.forEach((_, index) => setVar(el, `--k${index + 1}`, 1));
    },
    key,
  );
}
