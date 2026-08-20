/**
 * Les valeurs d'une compétence / langue sont stockées comme un tableau JSON
 * de fragments HTML (même logique que `bullets` sur parcours_entries).
 * Les anciennes valeurs (texte simple séparé par des retours à la ligne
 * ou des virgules) restent lisibles.
 */
export function parseFactValues(value: string | null | undefined): string[] {
  if (!value) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((v): v is string => typeof v === "string" && v.trim() !== "");
      }
    } catch {
      /* valeur héritée : on retombe sur le découpage texte */
    }
  }
  const separator = /<\/p>|<br\s*\/?>/i.test(trimmed) ? /\r?\n/ : /\r?\n|,/;
  return trimmed
    .split(separator)
    .map((v) => v.trim())
    .filter(Boolean);
}

export function serializeFactValues(values: string[]): string {
  return JSON.stringify(values.map((v) => v.trim()).filter(Boolean));
}

/** Texte brut pour les aperçus du dashboard. */
export function factValuesToPlainText(value: string | null | undefined): string {
  return parseFactValues(value)
    .map((v) =>
      v
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join(" · ");
}
