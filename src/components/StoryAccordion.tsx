import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

type Item = { key: string; anchorId?: string; thumb?: string | null; label: string };

/**
 * Accordéon « façon story » : les pièces maîtresses restent visibles, le reste
 * se replie derrière une rangée de pastilles (vignettes) qui déplie la grille.
 */
export function StoryAccordion<T>({
  items,
  visible,
  meta,
  render,
  gridClass,
  noun = "réalisations",
}: {
  items: T[];
  visible: number;
  meta: (item: T) => Item;
  render: (item: T) => ReactNode;
  gridClass: string;
  noun?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const shown = items.slice(0, visible);
  const hidden = items.slice(visible);
  const hash = useRouterState({ select: (state) => state.location.hash });
  // Change à chaque navigation, même vers la même ancre : un défilement par demande, pas par dépliage.
  const visit = useRouterState({ select: (state) => state.location.state.__TSR_key ?? "" });
  const handled = useRef<string | null>(null);
  let target = "";
  try { target = decodeURIComponent(hash); } catch { /* Ancre mal formée. */ }
  const targetIndex = target ? items.findIndex((item) => meta(item).anchorId === target) : -1;
  const targetHidden = targetIndex >= visible;

  // Un seul propriétaire pour les ancres, y compris lors d'une navigation sur la même page.
  useEffect(() => {
    if (targetIndex < 0 || !targetHidden || handled.current === `${visit}#${target}`) return;
    setOpen(true);
    setMounted(true);
  }, [target, targetIndex, targetHidden, visit]);

  useEffect(() => {
    const request = `${visit}#${target}`;
    if (targetIndex < 0 || handled.current === request || (targetHidden && (!open || !mounted))) return;
    let cancelled = false;
    let frame = 0;
    const firstFrame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(async () => {
        // Attendre la vraie fin du dépliage, sans boucle ni délai arbitraire.
        const animations = targetHidden ? panelRef.current?.getAnimations() ?? [] : [];
        await Promise.allSettled(animations.map((animation) => animation.finished));
        if (cancelled) return;
        handled.current = request;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById(target)?.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(frame);
    };
  }, [target, targetIndex, targetHidden, open, mounted, visit]);

  if (hidden.length === 0) return <ul className={gridClass}>{shown.map(render)}</ul>;

  const bubbles = hidden.slice(0, 5).map(meta);

  const toggle = () => {
    if (open) {
      // À la fermeture, ne remonter que si le haut du bloc a quitté l'écran.
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    if (!open) setMounted(true);
    setOpen(!open);
  };

  return (
    <div ref={rootRef}>
      <ul className={gridClass}>{shown.map(render)}</ul>

      <div
        ref={panelRef}
        id={panelId}
        aria-hidden={!open}
        className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          {mounted && <ul className={`${gridClass} pt-6`}>{hidden.map(render)}</ul>}
        </div>
      </div>

      <Button
        variant="outline"
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="group micro-button focus-ring mt-6 flex h-auto min-h-16 w-full items-center gap-3 whitespace-normal rounded-full border border-border bg-card/60 px-3 py-2.5 text-left backdrop-blur sm:gap-4"
      >
        {!open && (
          <span className="flex shrink-0 -space-x-3" aria-hidden="true">
            {bubbles.map((b, i) => (
              <span
                key={b.key}
                className={`relative h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-background transition-transform duration-300 group-hover:-translate-y-0.5 ${i > 2 ? "hidden sm:inline-flex" : "inline-flex"}`}
                style={{
                  zIndex: 10 - i,
                  transitionDelay: `${i * 40}ms`,
                }}
                aria-hidden
              >
                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-background">
                  {b.thumb ? (
                    <img src={b.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-serif text-sm text-ocean">{b.label.slice(0, 1)}</span>
                  )}
                </span>
              </span>
            ))}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">
            {open ? `Replier les ${hidden.length} ${noun}` : `Voir ${hidden.length} autre${hidden.length > 1 ? "s" : ""} ${noun}`}
          </span>
        </span>
        <span
          aria-hidden
          className={`mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ocean text-accent-foreground transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        >
          <ChevronDown aria-hidden="true" className="h-4 w-4" />
        </span>
      </Button>
    </div>
  );
}
