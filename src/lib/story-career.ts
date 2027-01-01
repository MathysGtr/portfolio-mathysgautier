/** Story CV: which Parcours categories are told, in which block and order. No label is written here. */

export const EXPERIENCE_SLUGS = ["journalisme", "engagements", "autres"] as const;
export const FORMATION_SLUG = "formations";
/** The categories read by /recit; competences and langues stay on /parcours. */
export const CAREER_SLUGS: string[] = [FORMATION_SLUG, ...EXPERIENCE_SLUGS];

export type CareerCategory = { slug: string; label: string; display_order: number };
export type CareerGroup<T> = { slug: string; label: string; rows: T[] };
export type CareerBlocks<T> = { experiences: CareerGroup<T>[]; formations: CareerGroup<T> | null };

/**
 * Formations first, then experience categories in the explicit story order.
 * Inside a category the entries keep the order of /parcours (display_order); empty categories are left out.
 */
export function careerBlocks<T extends { category: string; display_order: number }>(
  categories: readonly CareerCategory[],
  rows: readonly T[],
): CareerBlocks<T> {
  const groups = [...categories]
    .filter((category) => CAREER_SLUGS.includes(category.slug))
    .sort((a, b) => CAREER_SLUGS.indexOf(a.slug) - CAREER_SLUGS.indexOf(b.slug))
    .map((category) => ({
      slug: category.slug,
      label: category.label,
      rows: rows.filter((row) => row.category === category.slug).sort((a, b) => a.display_order - b.display_order),
    }))
    .filter((group) => group.rows.length > 0);
  return {
    experiences: groups.filter((group) => group.slug !== FORMATION_SLUG),
    formations: groups.find((group) => group.slug === FORMATION_SLUG) ?? null,
  };
}

/** Gently waving vertical thread in a 16 × 1000 box, stretched to the height of its list. */
export function railPath(segments: number): string {
  const count = Math.max(2, Math.round(segments));
  const step = 1000 / count;
  const fix = (value: number) => Math.round(value * 100) / 100;
  let d = "M8 0";
  for (let index = 0; index < count; index += 1) {
    const x = index % 2 ? 4 : 12;
    d += ` C${x} ${fix(index * step + step / 3)} ${x} ${fix(index * step + (step * 2) / 3)} 8 ${fix((index + 1) * step)}`;
  }
  return d;
}
