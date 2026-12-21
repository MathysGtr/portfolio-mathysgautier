/** Pure scroll maths for the story hooks; kept apart so it can be tested without a browser. */
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const round4 = (value: number) => Math.round(value * 10000) / 10000;
export const smoothstep = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

export type Phase = [number, number];

/** Chapter crossing the screen: p over the whole crossing, pIn while entering, pOut while leaving. */
export function chapterProgress(top: number, height: number, viewport: number) {
  const bottom = top + height;
  return {
    p: round4(clamp01((viewport - top) / (viewport + height))),
    pIn: round4(clamp01((viewport - top) / viewport)),
    pOut: round4(clamp01((viewport - bottom) / viewport)),
  };
}

/**
 * Block read against a line of the screen (`anchor`, share of its height from the top):
 * 0 when the top of the block reaches the line, 1 when its bottom does.
 */
export const anchorProgress = (top: number, height: number, viewport: number, anchor = 0.6) =>
  round4(clamp01((viewport * anchor - top) / Math.max(height, 1)));

/** More than one screen away: nothing to update. */
export const isFarAway = (top: number, height: number, viewport: number) =>
  top > viewport * 2 || top + height < -viewport;

/**
 * Stacked cards: share of a card hidden by the next one, 0 while the next card
 * is still below it, 1 once it rests `stride` under the card's top edge.
 */
export const stackCover = (top: number, height: number, nextTop: number, stride: number) =>
  round4(clamp01((top + height - nextTop) / Math.max(height - stride, 1)));

/** Pinned container of N screens: p over the pinned distance, one smoothed k per phase. */
export function pinProgress(top: number, height: number, viewport: number, phases: Phase[] = []) {
  const p = clamp01(-top / Math.max(height - viewport, 1));
  return {
    p: round4(p),
    k: phases.map(([from, to]) => round4(smoothstep((p - from) / Math.max(to - from, 0.0001)))),
  };
}
