import { useEffect, type RefObject } from "react";

const IDLE_MS = 500;

/** The lens shows only while a mouse or a finger is gliding over the page. */
export function usePointerLens(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let idle = 0;
    let x = 0;
    let y = 0;

    const write = () => {
      frame = 0;
      const rect = layer.getBoundingClientRect();
      layer.style.setProperty("--lx", `${Math.round(x - rect.left)}px`);
      layer.style.setProperty("--ly", `${Math.round(y - rect.top)}px`);
      layer.setAttribute("data-lens", "pointer");
    };
    const rest = () => layer.setAttribute("data-lens", "leaving");
    const move = (nextX: number, nextY: number) => {
      x = nextX;
      y = nextY;
      window.clearTimeout(idle);
      idle = window.setTimeout(rest, IDLE_MS);
      if (!frame) frame = requestAnimationFrame(write);
    };
    const overFooter = (target: EventTarget | null) =>
      target instanceof Element && target.closest("footer") !== null;
    const onPointer = (event: PointerEvent) => {
      if (overFooter(event.target)) rest();
      else if (event.pointerType !== "touch") move(event.clientX, event.clientY);
    };
    const onTouch = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (overFooter(event.target)) rest();
      else if (touch) move(touch.clientX, touch.clientY);
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchmove", onTouch);
      window.clearTimeout(idle);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}
