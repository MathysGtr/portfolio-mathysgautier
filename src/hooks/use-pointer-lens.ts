import { useEffect, type RefObject } from "react";

const IDLE_MS = 1500;
const FADE_MS = 300;

/**
 * Moves the lens layer (--lx / --ly) under a fine pointer hovering its parent.
 * One write per frame, no React state. Without a pointer, or after 1.5 s of
 * rest, the layer goes back to its own CSS drift.
 */
export function usePointerLens(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const layer = ref.current;
    const host = layer?.parentElement;
    if (!layer || !host) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let idle = 0;
    let fade = 0;
    let x = 0;
    let y = 0;

    const write = () => {
      frame = 0;
      const rect = layer.getBoundingClientRect();
      layer.style.setProperty("--lx", `${Math.round(x - rect.left)}px`);
      layer.style.setProperty("--ly", `${Math.round(y - rect.top)}px`);
      layer.setAttribute("data-lens", "pointer");
    };
    const release = () => {
      layer.setAttribute("data-lens", "leaving");
      fade = window.setTimeout(() => {
        layer.style.removeProperty("--lx");
        layer.style.removeProperty("--ly");
        layer.removeAttribute("data-lens");
      }, FADE_MS);
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      window.clearTimeout(idle);
      window.clearTimeout(fade);
      idle = window.setTimeout(release, IDLE_MS);
      if (!frame) frame = requestAnimationFrame(write);
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      host.removeEventListener("pointermove", onMove);
      window.clearTimeout(idle);
      window.clearTimeout(fade);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}
