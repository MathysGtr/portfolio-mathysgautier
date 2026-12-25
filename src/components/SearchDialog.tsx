import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { BarChart3, Files, FolderOpen, Mic, Newspaper, type LucideIcon } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { searchGroups } from "@/lib/search-filter";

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
  type SearchEntry,
  type SearchCategory,
} from "@/data/search-index";

const GROUP_ICONS: Record<SearchCategory, LucideIcon> = {
  Pages: Files,
  Articles: Newspaper,
  Podcasts: Mic,
  Dataviz: BarChart3,
  Projets: FolderOpen,
};

export default function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const setOpen = onOpenChange;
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

  const entries = useMemo(() => [...STATIC_PAGES, ...remote], [remote]);

  const results = useMemo(() => searchGroups(entries, query), [entries, query]);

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
      <DialogContent className="search-dialog overflow-hidden p-0">
        <DialogTitle className="sr-only">Recherche</DialogTitle>
        <Command
          shouldFilter={false}
          className="search-command"
        >
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Rechercher un article, une dataviz, une page…"
            className="search-input"
          />
          <CommandList className="search-results">
            <CommandEmpty>Aucun résultat.</CommandEmpty>
            {results.map(([category, items], index) => {
              const Icon = GROUP_ICONS[category];
              return (
              <div key={category}>
                {index > 0 && <CommandSeparator />}
                <CommandGroup heading={<span className="search-group-heading"><Icon aria-hidden="true" />{category}</span>}>
                  {items.map((item, itemIndex) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => go(item)}
                      className="search-result"
                      style={{ "--search-delay": `${Math.min(index * 45 + itemIndex * 24, 240)}ms` } as CSSProperties}
                    >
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
              );
            })}
          </CommandList>
          <div className="search-keyboard" aria-hidden="true">
            <kbd>↑</kbd><kbd>↓</kbd><span>·</span><kbd>↵</kbd><span>·</span><kbd>Esc</kbd>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
