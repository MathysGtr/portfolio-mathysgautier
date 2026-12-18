import { useCallback, useEffect, useState } from "react";

export type ViewPreference = "onglets" | "recit";

/** Même famille que mg-theme : la vue choisie est mémorisée dans le navigateur, sans cookie. */
export const VIEW_STORAGE_KEY = "mg-view";
const CHANGE_EVENT = "mg-view-change";

function readView(): ViewPreference {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "recit" ? "recit" : "onglets";
  } catch {
    return "onglets";
  }
}

/**
 * Vue préférée (« onglets » par défaut). `mounted` reste faux pendant le rendu serveur et
 * l'hydratation ; la valeur suit les autres contrôles de la page et les autres onglets du navigateur.
 */
export function useViewPreference() {
  const [view, setState] = useState<ViewPreference>("onglets");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setState(readView());
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === VIEW_STORAGE_KEY) sync();
    };
    sync();
    setMounted(true);
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setView = useCallback((next: ViewPreference) => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      /* localStorage indisponible : la vue change quand même pour cette visite */
    }
    setState(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { view, mounted, setView };
}
