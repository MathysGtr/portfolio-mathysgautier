import { useLayoutEffect } from "react";
import { dehydrate, hydrate, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const CACHE_KEY = "mg-query-cache";
const CACHE_MAX_AGE = 5 * 60 * 1000;
const CACHE_BUSTER = "v3-public-only";

const PUBLIC_QUERY_KEYS = new Set([
  "portfolio",
  "projets",
  "projets-count",
  "parcours",
  "dataviz-projects",
  "home-highlights",
  "home-editorial-favorites",
  "recit-chapters",
]);

function isPublicQueryKey(queryKey: QueryKey): boolean {
  return queryKey.length === 1 && typeof queryKey[0] === "string" && PUBLIC_QUERY_KEYS.has(queryKey[0]);
}

interface PersistedQueryCache {
  timestamp: number;
  buster: string;
  state: ReturnType<typeof dehydrate>;
}

function isPersistedQueryCache(value: unknown): value is PersistedQueryCache {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<PersistedQueryCache>;
  return (
    typeof candidate.timestamp === "number" &&
    typeof candidate.buster === "string" &&
    typeof candidate.state === "object" &&
    candidate.state !== null
  );
}

/**
 * Restaure et sauvegarde uniquement les requêtes publiques dans localStorage.
 * Monté côté client uniquement (aucun rendu) : le contenu déjà consulté
 * s'affiche instantanément au retour sur le site.
 */
export function QueryPersistence() {
  const queryClient = useQueryClient();

  // useLayoutEffect : la restauration a lieu AVANT le premier affichage,
  // ce qui évite tout changement visuel tardif après le rendu initial.
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let persistenceEnabled = true;

    try {
      const serializedCache = window.localStorage.getItem(CACHE_KEY);
      if (serializedCache) {
        const persisted: unknown = JSON.parse(serializedCache);
        if (
          isPersistedQueryCache(persisted) &&
          persisted.buster === CACHE_BUSTER &&
          Date.now() - persisted.timestamp <= CACHE_MAX_AGE
        ) {
          // On ne restaure que les requêtes absentes du cache : les données
          // fraîches du rendu serveur ne sont jamais écrasées par du cache local.
          const cache = queryClient.getQueryCache();
          const state = {
            ...persisted.state,
            mutations: [],
            queries: (persisted.state.queries ?? []).filter((query) =>
              isPublicQueryKey(query.queryKey) && query.state.status === "success" && !cache.get(query.queryHash),
            ),
          };
          hydrate(queryClient, state);
        } else {
          window.localStorage.removeItem(CACHE_KEY);
        }
      }
    } catch {
      // localStorage indisponible (mode privé, quota) : on ignore silencieusement.
    }

    const unsubscribe = queryClient.getQueryCache().subscribe(() => {
      if (!persistenceEnabled) return;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (!persistenceEnabled) return;
        try {
          const persisted: PersistedQueryCache = {
            timestamp: Date.now(),
            buster: CACHE_BUSTER,
            state: dehydrate(queryClient, {
              shouldDehydrateQuery: (query) =>
                query.state.status === "success" && isPublicQueryKey(query.queryKey),
              shouldDehydrateMutation: () => false,
            }),
          };
          window.localStorage.setItem(CACHE_KEY, JSON.stringify(persisted));
        } catch {
          // Le cache mémoire continue de fonctionner si la persistance échoue.
        }
      }, 1000);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") persistenceEnabled = true;
      if (event !== "SIGNED_OUT") return;
      // Une sauvegarde retardée ne doit pas recréer le cache après la déconnexion.
      persistenceEnabled = false;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = undefined;
      try {
        window.localStorage.removeItem(CACHE_KEY);
      } catch {
        // La persistance reste suspendue même si localStorage est indisponible.
      }
    });

    return () => {
      if (saveTimer) clearTimeout(saveTimer);
      unsubscribe();
      subscription.unsubscribe();
    };
  }, [queryClient]);

  return null;
}
