import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";

const NAV_ITEMS: ReadonlyArray<{ to: string; label: string }> = [
  { to: "/", label: "Accueil" },
  { to: "/portfolio", label: "Portfolio" },
  { to: "/dataviz", label: "Dataviz" },
  { to: "/projets", label: "Projets" },
  { to: "/parcours", label: "Parcours" },
  { to: "/contact", label: "Contact" },
];

/** Safe DOM id derived from an article href. Kept in sync with portfolio.tsx. */
export function articleAnchorId(href: string): string {
  return `article-${href.replace(/[^a-zA-Z0-9]/g, "-").slice(0, 100)}`;
}

type PaletteArticle = { title: string; href: string; anchor: string };

function isTextInputActive(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return false;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [articles, setArticles] = useState<PaletteArticle[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("articles")
        .select("title,href")
        .eq("is_published", true);
      if (cancelled || !data) return;
      setArticles(
        data
          .filter((a) => a.title && a.href)
          .map((a) => ({
            title: a.title as string,
            href: a.href as string,
            anchor: articleAnchorId(a.href as string),
          })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (isTextInputActive() && !open) return;
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function goto(to: string) {
    setOpen(false);
    navigate({ to });
  }

  function gotoArticle(a: PaletteArticle) {
    setOpen(false);
    try {
      sessionStorage.setItem("pendingArticleAnchor", a.anchor);
    } catch {
      /* ignore */
    }
    navigate({ to: "/portfolio", hash: a.anchor });
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Rechercher une page ou un article…" />
      <CommandList>
        <CommandEmpty>Aucun résultat.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {NAV_ITEMS.map((item) => (
            <CommandItem
              key={item.to}
              value={`nav ${item.label}`}
              onSelect={() => goto(item.to)}
            >
              {item.label}
            </CommandItem>
          ))}
        </CommandGroup>
        {articles.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Articles">
              {articles.map((a) => (
                <CommandItem
                  key={a.href}
                  value={`article ${a.title}`}
                  onSelect={() => gotoArticle(a)}
                >
                  <span className="truncate">{a.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
