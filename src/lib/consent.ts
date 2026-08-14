/**
 * Gestion du consentement RGPD (stockage local, aucun cookie tiers).
 * Catégories : "necessary" (toujours actif) et "analytics" (mesure d'audience interne).
 */

export type ConsentCategories = {
  necessary: true;
  analytics: boolean;
};

export type ConsentState = ConsentCategories & { date: string; version: number };

const STORAGE_KEY = "mg-cookie-consent";
export const CONSENT_VERSION = 1;
export const CONSENT_EVENT = "mg-consent-change";

export function readConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (parsed?.version !== CONSENT_VERSION) return null;
    return {
      necessary: true,
      analytics: Boolean(parsed.analytics),
      date: typeof parsed.date === "string" ? parsed.date : new Date().toISOString(),
      version: CONSENT_VERSION,
    };
  } catch {
    return null;
  }
}

export function saveConsent(analytics: boolean): ConsentState {
  const state: ConsentState = {
    necessary: true,
    analytics,
    date: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* stockage indisponible : consentement valable pour la session courante */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: state }));
  return state;
}

export function resetConsent() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}

/** Vrai uniquement si l'utilisateur a explicitement accepté la mesure d'audience. */
export function hasAnalyticsConsent(): boolean {
  return readConsent()?.analytics === true;
}
