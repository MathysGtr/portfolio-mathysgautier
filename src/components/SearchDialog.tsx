import { useEffect, useMemo, useState } from "react";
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
} from "@/data/search-index";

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
