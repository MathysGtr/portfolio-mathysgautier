import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import Fuse from "fuse.js";
import { Search as SearchIcon } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  STATIC_PAGES,
  fetchSearchIndex,
  type SearchCategory,
  type SearchEntry,
} from "@/data/search-index";

const OPEN_EVENT = "mg:open-search";

/** Ouvre la recherche depuis n'importe où (bouton de navigation, lien, etc.). */
export function openSearch() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const CATEGORY_ORDER: ReadonlyArray<SearchCategory> = [
  "Pages",
  "Articles",
  "Podcasts",
  "Dataviz",
  "Projets",
];

function isTextInputActive(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return el.isContentEditable;
}

export function Search() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<SearchEntry[]>([]);

  // Index chargé une seule fois, à la première ouverture (recherche 100 % locale ensuite).
  useEffect(() => {
    if (!open || remote.length > 0) return;
    let cancelled = false;
    fetchSearchIndex()
      .then((entries) => {
        if (!cancelled) setRemote(entries);
      })
      .catch(() => {
        /* la recherche reste utilisable sur les pages statiques */
      });
    return () => {
      cancelled = true;
    };
  }, [open, remote.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (isTextInputActive() && !open) return;
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, [open]);

  const entries = useMemo(() => [...STATIC_PAGES, ...remote], [remote]);

  const fuse = useMemo(
    () =>
      new Fuse(entries, {
        keys: [
          { name: "title", weight: 0.6 },
          { name: "subtitle", weight: 0.25 },
          { name: "keywords", weight: 0.15 },
        ],
        threshold: 0.38,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }),
    [entries],
  );

  const results = useMemo(() => {
    const q = query.trim();
    const list = q.length < 2 ? entries : fuse.search(q, { limit: 30 }).map((r) => r.item);
    const grouped = new Map<SearchCategory, SearchEntry[]>();
    for (const item of list) {
      const bucket = grouped.get(item.category) ?? [];
      if (bucket.length >= 6) continue;
      bucket.push(item);
      grouped.set(item.category, bucket);
    }
    return CATEGORY_ORDER.filter((c) => grouped.has(c)).map(
      (c) => [c, grouped.get(c)!] as const,
    );
  }, [query, entries, fuse]);

  function go(entry: SearchEntry) {
    setOpen(false);
    setQuery("");
    if (entry.hash) {
      try {
        sessionStorage.setItem("pendingArticleAnchor", entry.hash);
      } catch {
        /* ignore */
      }
      navigate({ to: entry.to, hash: entry.hash });
      return;
    }
    navigate({ to: entry.to });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="overflow-hidden p-0">
        <DialogTitle className="sr-only">Recherche</DialogTitle>
        <Command
          shouldFilter={false}
          className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3"
        >
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Rechercher un article, une dataviz, une page…"
          />
          <CommandList className="max-h-[60vh]">
            <CommandEmpty>Aucun résultat.</CommandEmpty>
            {results.map(([category, items], index) => (
              <div key={category}>
                {index > 0 && <CommandSeparator />}
                <CommandGroup heading={category}>
                  {items.map((item) => (
                    <CommandItem key={item.id} value={item.id} onSelect={() => go(item)}>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate">{item.title}</span>
                        {item.subtitle && (
                          <span className="truncate text-xs text-muted-foreground">
                            {item.subtitle}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </div>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

/** Bouton d'ouverture de la recherche, utilisable dans les barres de navigation. */
export function SearchButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openSearch}
      aria-label="Rechercher sur le site"
      title="Rechercher (⌘K)"
      className={`flex h-9 w-9 items-center justify-center rounded-full text-foreground/60 transition-all duration-300 ease-out hover:bg-foreground/5 hover:text-foreground ${className}`}
    >
      <SearchIcon className="h-4 w-4" strokeWidth={1.75} />
    </button>
  );
}
