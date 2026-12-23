import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_VIEW,
  VIEW_STORAGE_KEY,
  parseViewPreference,
  type ViewPreference,
} from "@/lib/view-preference";

export type { ViewPreference } from "@/lib/view-preference";

/** Même famille que mg-theme : la vue choisie est mémorisée dans le navigateur, sans cookie. */
const CHANGE_EVENT = "mg-view-change";

function readView(): ViewPreference {
  try {
    return parseViewPreference(localStorage.getItem(VIEW_STORAGE_KEY));
  } catch {
    return DEFAULT_VIEW;
  }
}

/**
 * Vue préférée (DEFAULT_VIEW sans choix enregistré). `mounted` reste faux pendant le rendu serveur
 * et l'hydratation ; la valeur suit les autres contrôles et les autres onglets du navigateur.
 */
export function useViewPreference() {
  const [view, setState] = useState<ViewPreference>(DEFAULT_VIEW);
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
