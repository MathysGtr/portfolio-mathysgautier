export type ViewPreference = "onglets" | "recit";

/** Vue utilisée quand aucun choix valide n'est enregistré dans le navigateur. */
export const DEFAULT_VIEW: ViewPreference = "recit";
export const VIEW_STORAGE_KEY = "mg-view";
export const VIEW_PATHS = {
  onglets: "/onglets",
  recit: "/",
} as const;

export function parseViewPreference(value: string | null): ViewPreference {
  return value === "onglets" || value === "recit" ? value : DEFAULT_VIEW;
}
