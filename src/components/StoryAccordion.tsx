import { useEffect, useId, useState, type ReactNode } from "react";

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
  const panelId = useId();
  const shown = items.slice(0, visible);
  const hidden = items.slice(visible);

  // Ouvre automatiquement si un lien (recherche, partage) pointe vers un élément replié.
  useEffect(() => {
    const check = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      if (h && hidden.some((it) => meta(it).anchorId === h)) {
        setOpen(true);
        requestAnimationFrame(() => document.getElementById(h)?.scrollIntoView({ block: "start" }));
      }
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden.length]);

  if (hidden.length === 0) return <ul className={gridClass}>{shown.map(render)}</ul>;

  const bubbles = hidden.slice(0, 6).map(meta);

  return (
    <div>
      <ul className={gridClass}>{shown.map(render)}</ul>

      <div
        id={panelId}
        className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0, visibility: open ? "visible" : "hidden", transitionProperty: "grid-template-rows, opacity, visibility" }}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className={`${gridClass} pt-6`}>{hidden.map(render)}</ul>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={(e) => {
          const btn = e.currentTarget;
          const wasOpen = open;
          setOpen(!wasOpen);
          if (wasOpen) {
            const root = btn.parentElement;
            requestAnimationFrame(() => root?.scrollIntoView({ block: "start", behavior: "smooth" }));
          }
        }}
        className="group micro-button focus-ring mt-6 flex w-full items-center gap-4 rounded-full border border-border bg-card/60 px-3 py-2.5 text-left backdrop-blur"
      >
        <span className="hidden shrink-0 -space-x-3 sm:flex">
          {(open ? bubbles.slice(0, 1) : bubbles).slice(0, 5).map((b, i) => (
            <span
              key={b.key}
              className="relative inline-flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-muted p-[2px] ring-2 ring-background transition-transform duration-300 group-hover:-translate-y-0.5"
              style={{
                background: "conic-gradient(from 210deg, var(--ocean-300), var(--ocean-700), var(--ocean-400), var(--ocean-300))",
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
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">
            {open ? "Replier" : `Voir ${hidden.length} autre${hidden.length > 1 ? "s" : ""} ${noun}`}
          </span>
          {!open && (
            <span className="block truncate text-xs text-muted-foreground">
              {bubbles.map((b) => b.label).join(" · ")}
            </span>
          )}
        </span>
        <span
          aria-hidden
          className={`mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ocean text-accent-foreground transition-transform duration-300 ${open ? "rotate-45" : ""}`}
        >
          +
        </span>
      </button>
    </div>
  );
}
