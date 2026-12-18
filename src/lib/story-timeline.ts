/** Story timeline: which entries to keep and in which order. The year is never displayed. */

/** First year found in a period label: four digits starting with 19 or 20, not part of a longer number. */
export function periodYear(period: string): number | null {
  const match = /(?:^|\D)((?:19|20)\d{2})(?!\d)/.exec(period);
  return match?.[1] ? Number(match[1]) : null;
}

/**
 * Keeps the first `limit` rows (in the order given) whose period holds a year,
 * then sorts them by ascending year; rows of the same year keep their order.
 */
export function timelineEntries<T extends { period: string }>(rows: readonly T[], limit = 6): { row: T; year: number }[] {
  const dated: { row: T; year: number }[] = [];
  for (const row of rows) {
    const year = periodYear(row.period);
    if (year !== null) dated.push({ row, year });
    if (dated.length === limit) break;
  }
  return dated.sort((a, b) => a.year - b.year);
}

export type CareerPoint = { x: number; y: number; t: number };

/**
 * Rising, smoothed curve through one point per entry, in a `width` × `height`
 * box. A point moves right with its rank and its year, and up with its rank.
 * `t` is the share of the curve drawn when it reaches the point.
 */
export function careerCurve(years: readonly number[], width: number, height: number, pad = 8): { d: string; points: CareerPoint[] } {
  const count = years.length;
  if (count === 0) return { d: "", points: [] };
  const first = Math.min(...years);
  const span = Math.max(Math.max(...years) - first, 1);
  const raw = years.map((year, index) => {
    const rank = count > 1 ? index / (count - 1) : 0.5;
    const along = (rank + (year - first) / span) / 2;
    return { x: pad + along * (width - pad * 2), y: height - pad - rank * (height - pad * 2) };
  });
  const fix = (value: number) => Math.round(value * 100) / 100;
  let d = `M${fix(raw[0]?.x ?? 0)} ${fix(raw[0]?.y ?? 0)}`;
  const lengths = [0];
  for (let index = 1; index < count; index += 1) {
    // Catmull-Rom segment written as a cubic Bézier.
    const p0 = raw[index - 2] ?? raw[index - 1];
    const p1 = raw[index - 1];
    const p2 = raw[index];
    const p3 = raw[index + 1] ?? p2;
    if (!p0 || !p1 || !p2 || !p3) continue;
    d += ` C${fix(p1.x + (p2.x - p0.x) / 6)} ${fix(p1.y + (p2.y - p0.y) / 6)} ${fix(p2.x - (p3.x - p1.x) / 6)} ${fix(p2.y - (p3.y - p1.y) / 6)} ${fix(p2.x)} ${fix(p2.y)}`;
    lengths.push((lengths[index - 1] ?? 0) + Math.hypot(p2.x - p1.x, p2.y - p1.y));
  }
  const total = lengths[count - 1] || 1;
  return { d, points: raw.map((point, index) => ({ x: fix(point.x), y: fix(point.y), t: Math.round(((lengths[index] ?? 0) / total) * 1000) / 1000 })) };
}
