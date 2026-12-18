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
