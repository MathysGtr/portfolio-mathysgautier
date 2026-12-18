/** Pure text cutting for the story: the parts always join back into the original text. */
export type PhrasePart = { text: string; phrase: number };

/** Cuts `text` around the first exact occurrence of each phrase; `phrase` is its index, or -1 for plain text. */
export function splitPhrases(text: string, phrases: readonly string[]): PhrasePart[] {
  const hits = phrases
    .map((phrase, index) => ({ index, start: phrase ? text.indexOf(phrase) : -1, length: phrase.length }))
    .filter((hit) => hit.start >= 0)
    .sort((a, b) => a.start - b.start);
  const parts: PhrasePart[] = [];
  let cursor = 0;
  for (const hit of hits) {
    if (hit.start < cursor) continue;
    if (hit.start > cursor) parts.push({ text: text.slice(cursor, hit.start), phrase: -1 });
    cursor = hit.start + hit.length;
    parts.push({ text: text.slice(hit.start, cursor), phrase: hit.index });
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), phrase: -1 });
  return parts;
}

/** Segments of `text` ending after each marker, plus the remainder, without their outer spaces. */
export function segmentsAfter(text: string, markers: readonly string[]): string[] {
  const segments: string[] = [];
  let cursor = 0;
  for (const marker of markers) {
    const at = text.indexOf(marker, cursor);
    if (at < 0) continue;
    const end = at + marker.length;
    segments.push(text.slice(cursor, end).trim());
    cursor = end;
  }
  const rest = text.slice(cursor).trim();
  if (rest) segments.push(rest);
  return segments;
}
