export type ViewsPoint = { label: string; count: number };

/** Integer, evenly spaced ticks, including a usable axis for an empty series. */
export function viewsScale(series: readonly ViewsPoint[]) {
  const maximum = Math.max(0, ...series.map((point) => point.count));
  const rawStep = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const fraction = rawStep / magnitude;
  const step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * magnitude;
  const ceiling = Math.max(step, Math.ceil(maximum / step) * step);
  const ticks = Array.from({ length: Math.round(ceiling / step) + 1 }, (_, i) => i * step);
  return { ceiling, ticks };
}