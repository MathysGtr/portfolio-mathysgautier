import { useEffect, useLayoutEffect, type RefObject } from "react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { anchorProgress, chapterProgress, isFarAway, pinProgress, stackCover, type Phase } from "@/lib/story-progress";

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

/**
 * Same as useInView, for each element matching `selector` inside the container:
 * every one gets its own data-in, so a tall chapter reveals its parts as they come.
 */
export function useInViewEach(ref: ElementRef, selector: string, { rootMargin = "0px 0px -12% 0px" }: { rootMargin?: string } = {}) {
  useLayoutEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      const rect = el.getBoundingClientRect();
      el.setAttribute("data-in", rect.top >= window.innerHeight || rect.bottom <= 0 ? "false" : "true");
    });
  }, [ref, selector]);

  useEffect(() => {
    const elements = Array.from(ref.current?.querySelectorAll<HTMLElement>(selector) ?? []);
    if (typeof IntersectionObserver === "undefined") {
      elements.forEach((el) => el.setAttribute("data-in", "true"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-in", "true");
          io.unobserve(entry.target);
        }
      },
      { rootMargin, threshold: 0 },
    );
    elements.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ref, selector, rootMargin]);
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

/**
 * For a pinned container (N × 100svh): writes --p and one smoothed --k1…--kn per phase,
 * on the container or on `targetRef` when parts outside it must follow the same phases.
 */
export function usePinProgress(
  ref: ElementRef,
  { phases = [], enabled = true, targetRef }: { phases?: Phase[]; enabled?: boolean; targetRef?: ElementRef } = {},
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
      const target = targetRef?.current ?? el;
      setVar(target, "--p", p);
      k.forEach((value, index) => setVar(target, `--k${index + 1}`, value));
    },
    (el) => {
      const target = targetRef?.current ?? el;
      setVar(target, "--p", 1);
      phases.forEach((_, index) => setVar(target, `--k${index + 1}`, 1));
    },
    key,
  );
}

/**
 * Stack of sticky cards: writes --cover (0→1) on each card, the share hidden
 * by the next one. Positions come from offsetTop, which ignores the cards' own
 * transforms. Reduced motion: nothing is covered.
 */
export function useStackProgress(ref: ElementRef, selector: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const motion = window.matchMedia(REDUCED);
    let cards: { card: HTMLElement; height: number; stickyTop: number }[] = [];
    const write = () => {
      if (motion.matches) {
        cards.forEach(({ card }) => setVar(card, "--cover", 0));
        return;
      }
      const rect = el.getBoundingClientRect();
      if (isFarAway(rect.top, rect.height, window.innerHeight)) return;
      // Sticky offsetTop changes during scroll: keep this read, but batch it
      // before writes. Heights and computed styles only change on layout.
      const tops = cards.map(({ card }) => card.offsetTop);
      cards.forEach(({ card, height, stickyTop }, index) => {
        const next = cards[index + 1];
        const nextTop = tops[index + 1];
        setVar(card, "--cover", next && nextTop !== undefined
          ? stackCover(tops[index] ?? 0, height, nextTop, next.stickyTop - stickyTop)
          : 0);
      });
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure(false));
    const measure = (observe = true) => {
      if (observe) observer?.disconnect();
      cards = Array.from(el.querySelectorAll<HTMLElement>(selector), (card) => ({
        card,
        height: card.offsetHeight,
        stickyTop: parseFloat(getComputedStyle(card).top) || 0,
      }));
      if (observe) {
        observer?.observe(el);
        cards.forEach(({ card }) => observer?.observe(card));
      }
      write();
    };
    measure();
    const unsubscribe = subscribeScroll(write);
    const remeasure = () => measure();
    window.addEventListener("resize", remeasure);
    motion.addEventListener("change", remeasure);
    const mutation = new MutationObserver(remeasure);
    mutation.observe(el, { childList: true, subtree: true });
    return () => {
      unsubscribe();
      observer?.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", remeasure);
      motion.removeEventListener("change", remeasure);
    };
  }, [ref, selector]);
}

/**
 * Writes --p as the block passes a line of the screen (`anchor`, 0.6 = 60 % of its height):
 * 0 when its top reaches the line, 1 when its bottom does. `after` runs in the same frame
 * for values derived from p; it must only read the element it is given.
 */
export function useAnchorProgress(ref: ElementRef, anchor = 0.6, after?: (el: HTMLElement, p: number) => void) {
  useScrollVars(
    ref,
    true,
    (el) => {
      const rect = el.getBoundingClientRect();
      if (isFarAway(rect.top, rect.height, window.innerHeight)) return;
      const p = anchorProgress(rect.top, rect.height, window.innerHeight, anchor);
      setVar(el, "--p", p);
      after?.(el, p);
    },
    (el) => {
      setVar(el, "--p", 1);
      after?.(el, 1);
    },
    `anchor:${anchor}`,
  );
}
