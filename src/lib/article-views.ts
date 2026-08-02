import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "article-views-session";

function seen(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function persist(ids: Set<string>) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    /* stockage indisponible : on ignore */
  }
}

/** Enregistre une vue d'article, une seule fois par article et par session. */
export function recordArticleView(articleId: string | undefined) {
  if (!articleId || typeof window === "undefined") return;
  const ids = seen();
  if (ids.has(articleId)) return;
  ids.add(articleId);
  persist(ids);
  void supabase
    .from("article_views")
    .insert({ article_id: articleId })
    .then(({ error }) => {
      if (error) {
        // Échec : on autorise une nouvelle tentative plus tard dans la session.
        const current = seen();
        current.delete(articleId);
        persist(current);
      }
    });
}
