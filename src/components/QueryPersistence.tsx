import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { persistQueryClient } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";

/**
 * Restaure et sauvegarde le cache des requêtes dans localStorage.
 * Monté côté client uniquement (aucun rendu) : le contenu déjà consulté
 * s'affiche instantanément au retour sur le site.
 */
export function QueryPersistence() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof window === "undefined") return;
    let dispose: (() => void) | undefined;
    try {
      const persister = createSyncStoragePersister({
        storage: window.localStorage,
        key: "mg-query-cache",
        throttleTime: 1000,
      });
      const [unsubscribe] = persistQueryClient({
        queryClient,
        persister,
        maxAge: 24 * 60 * 60 * 1000,
        buster: "v1",
      });
      dispose = unsubscribe;
    } catch {
      // localStorage indisponible (mode privé, quota) : on ignore silencieusement.
    }
    return () => dispose?.();
  }, [queryClient]);

  return null;
}
