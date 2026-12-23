import { useRef, type KeyboardEvent } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { GalleryVertical, LayoutGrid } from "lucide-react";
import { useViewPreference } from "@/hooks/use-view-preference";
import { DEFAULT_VIEW, VIEW_PATHS, type ViewPreference } from "@/lib/view-preference";

const OPTIONS = [
  { value: "onglets", label: "Onglets", icon: LayoutGrid },
  { value: "recit", label: "Scrollytelling", icon: GalleryVertical },
] as const;

/** Sélecteur de vue : la préférence est enregistrée avant de rejoindre la page choisie. */
export function ViewToggle({
  variant = "segmented",
  tooltip = false,
  className = "",
}: {
  variant?: "segmented" | "icon";
  tooltip?: boolean;
  className?: string;
}) {
  const { view, mounted, setView } = useViewPreference();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const group = useRef<HTMLDivElement>(null);
  const displayedView = pathname === VIEW_PATHS.recit ? "recit" : pathname === VIEW_PATHS.onglets ? "onglets" : null;
  // Rien n'est coché avant le montage : le serveur ne connaît pas la préférence.
  const current: ViewPreference | null = mounted ? (displayedView ?? view) : null;

  const choose = (next: ViewPreference) => {
    setView(next);
    const to = VIEW_PATHS[next];
    if (pathname !== to) void navigate({ to });
  };

  if (variant === "icon") {
    const target = OPTIONS[current === "recit" ? 0 : 1];
    const Icon = target.icon;
    return (
      <button
        type="button"
        data-text-exempt=""
        aria-label={target.label}
        title={target.label}
        onClick={() => choose(target.value)}
        className={`group relative flex h-9 w-9 items-center justify-center rounded-full text-foreground/60 transition-all duration-300 ease-out hover:bg-foreground/5 hover:text-foreground ${className}`}
      >
        {mounted ? <Icon className="h-4 w-4" strokeWidth={1.75} /> : <span className="h-4 w-4" aria-hidden="true" />}
        {tooltip && (
          <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-full glass px-3 py-1 text-xs opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0">
            {target.label}
          </span>
        )}
      </button>
    );
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + OPTIONS.length) % OPTIONS.length;
    const option = OPTIONS[next];
    if (!option) return;
    group.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
    choose(option.value);
  };

  return (
    <div ref={group} role="radiogroup" aria-label="Vue" data-text-exempt="" className={`shrink-0 items-center gap-0.5 ${className}`}>
      {OPTIONS.map((option, index) => {
        const Icon = option.icon;
        const checked = current === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={(current ?? DEFAULT_VIEW) === option.value ? 0 : -1}
            onClick={() => choose(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean active:scale-95 ${
              checked ? "bg-ocean-50 text-ocean" : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
