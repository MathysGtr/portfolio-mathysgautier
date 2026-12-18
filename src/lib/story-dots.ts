/**
 * Deterministic layouts for the text-free dot composition of the story:
 * a grid, a cloud and eight bars, in vmin around the centre of the stage.
 * The generator has a fixed seed, so server and browser render the same dots.
 */
export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Dot = { gx: number; gy: number; sx: number; sy: number; bx: number; by: number };

const COLUMNS = 8;
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Heights of the eight bars: they always add up to `count`, each at least 1. */
export function barHeights(count: number, random: () => number): number[] {
  const base = Math.floor(count / COLUMNS);
  const heights = Array.from({ length: COLUMNS }, (_, index) => base + (index < count % COLUMNS ? 1 : 0));
  for (let move = 0; move < COLUMNS * 5; move += 1) {
    const from = Math.floor(random() * COLUMNS);
    const to = Math.floor(random() * COLUMNS);
    if (from === to || (heights[from] ?? 0) <= 1) continue;
    heights[from] = (heights[from] ?? 0) - 1;
    heights[to] = (heights[to] ?? 0) + 1;
  }
  return heights;
}

/** `count` dots (a multiple of 8) with their three positions; `step` is the grid pitch in vmin. */
export function dotLayout(count: number, seed = 20260705, step = 7): Dot[] {
  const random = mulberry32(seed);
  const rows = count / COLUMNS;
  const heights = barHeights(count, random);
  const tallest = Math.max(...heights);
  const barStep = Math.min(step * 0.62, (rows * step) / tallest);
  const baseline = (rows * step) / 2;

  const bars: { x: number; y: number }[] = [];
  heights.forEach((height, column) => {
    for (let level = 0; level < height; level += 1) {
      bars.push({ x: (column - (COLUMNS - 1) / 2) * step, y: baseline - level * barStep });
    }
  });

  const dots: Dot[] = [];
  // Column by column, so each dot mostly travels to a bar near its own column.
  for (let column = 0; column < COLUMNS; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      const bar = bars[dots.length] ?? { x: 0, y: 0 };
      // Cloud: two uniform draws averaged, denser towards the centre.
      const sx = (random() + random() - 1) * step * COLUMNS * 0.62;
      const sy = (random() + random() - 1) * step * rows * 0.62;
      dots.push({
        gx: round2((column - (COLUMNS - 1) / 2) * step),
        gy: round2((row - (rows - 1) / 2) * step),
        sx: round2(sx),
        sy: round2(sy),
        bx: round2(bar.x),
        by: round2(bar.y),
      });
    }
  }
  return dots;
}
