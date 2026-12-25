import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

const STORAGE_KEY = "mg-theme";
const THEME_EVENT = "mg:theme-change";

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

function readTheme(system: Theme): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      if (stored !== "light" && stored !== "dark") {
        const choice: unknown = JSON.parse(stored);
        if (
          choice && typeof choice === "object" &&
          "theme" in choice && "system" in choice &&
          (choice.theme === "light" || choice.theme === "dark") &&
          choice.system === system
        ) return choice.theme;
      }
      // Les anciennes valeurs simples et les choix expirés sont supprimés une fois.
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* localStorage indisponible */
  }
  return system;
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const initial = readTheme(mq.matches ? "dark" : "light");
    setTheme(initial);
    applyTheme(initial);
    setMounted(true);

    // Tout changement de l’appareil annule le choix manuel précédent.
    const onChange = (e: MediaQueryListEvent) => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      const next: Theme = e.matches ? "dark" : "light";
      setTheme(next);
      applyTheme(next);
    };
    const sync = () => setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    mq.addEventListener("change", onChange);
    window.addEventListener(THEME_EVENT, sync);
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener(THEME_EVENT, sync);
    };
  }, []);

  const toggle = () => {
    const next: Theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
    try {
      const system: Theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: next, system }));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Activer le thème clair" : "Activer le thème sombre"}
      title={isDark ? "Thème clair" : "Thème sombre"}
      aria-pressed={isDark}
      className={`flex h-9 w-9 items-center justify-center rounded-full text-foreground/60 transition-all duration-300 ease-out hover:bg-foreground/5 hover:text-foreground ${className}`}
    >
      {mounted ? (
        isDark ? (
          <Sun className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Moon className="h-4 w-4" strokeWidth={1.75} />
        )
      ) : (
        <span className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
