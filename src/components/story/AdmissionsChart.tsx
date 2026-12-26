import type { CSSProperties } from "react";
import {
  ADMISSIONS_CREDIT,
  ADMISSIONS_NOTE,
  ADMISSIONS_SERIES,
  ADMISSIONS_SUBTITLE,
  ADMISSIONS_TITLE,
  ADMISSIONS_YEARS,
  type LabelSide,
} from "@/lib/admissions-data";

const MAX = 55;
const TICKS = Array.from({ length: MAX / 5 + 1 }, (_, index) => index * 5);
const number = (value: number) => String(value).replace(".", ",");

// Fixed seed: the same starting cloud on the server and in the browser.
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Courbe lissée qui passe par chaque point sans jamais dépasser les valeurs (monotone). */
function smoothPath(points: [number, number][]) {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === slopes.length) return slopes[i - 1];
    return slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2;
  });
  slopes.forEach((slope, i) => {
    if (slope === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      return;
    }
    const length = Math.hypot(tangents[i] / slope, tangents[i + 1] / slope);
    if (length > 3) {
      tangents[i] *= 3 / length;
      tangents[i + 1] *= 3 / length;
    }
  });
  const f = (value: number) => value.toFixed(1);
  return points.slice(1).reduce(
    (path, [x, y], i) => {
      const [x0, y0] = points[i];
      const third = (x - x0) / 3;
      return `${path} C${f(x0 + third)},${f(y0 + tangents[i] * third)} ${f(x - third)},${f(y - tangents[i + 1] * third)} ${f(x)},${f(y)}`;
    },
    `M${f(points[0][0])},${f(points[0][1])}`,
  );
}

function Plot({ compact }: { compact: boolean }) {
  const width = compact ? 360 : 1000;
  const height = compact ? 320 : 500;
  const font = compact ? 11 : 16;
  const top = compact ? 12 : 16;
  const bottom = compact ? 24 : 32;
  const first = compact ? 60 : 92;
  const last = compact ? width - 16 : width - 186;
  const x = (index: number) => first + (index * (last - first)) / (ADMISSIONS_YEARS.length - 1);
  const y = (value: number) => top + ((MAX - value) / MAX) * (height - top - bottom);
  const random = seeded(2021);
  const step = x(1) - x(0);

  const place = (side: LabelSide, px: number, py: number) => {
    if (side === "left") return { x: px - 9, y: py + font * 0.35, textAnchor: "end" as const };
    if (side === "right") return { x: px + 10, y: py + font * 0.35, textAnchor: "start" as const };
    const dy = side === "above" ? -(compact ? 8 : 12) : font + (compact ? 6 : 8);
    return { x: px, y: py + dy, textAnchor: "middle" as const };
  };

  return (
    <svg
      className={compact ? "is-compact" : "is-wide"}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      fontSize={font}
    >
      <rect x={x(2)} y={top} width={step} height={height - top - bottom} fill="#f1f1f1" />
      {TICKS.map((tick) => (
        <g key={tick}>
          <line
            x1={compact ? 4 : 8}
            x2={last + 10}
            y1={y(tick)}
            y2={y(tick)}
            stroke={tick === 0 ? "#222" : "#e4e4e4"}
          />
          <text x={compact ? 4 : 8} y={y(tick) - 4} fill="#8a8a8a">
            {tick}
          </text>
        </g>
      ))}
      {ADMISSIONS_YEARS.map((year, index) => (
        <text key={year} x={x(index)} y={height - 6} textAnchor="middle" fill="#666">
          {compact && index % 2 ? "" : year}
        </text>
      ))}
      {ADMISSIONS_SERIES.map((series) => (
        <path
          key={series.name}
          className="admissions-line"
          d={smoothPath(series.values.map((value, index) => [x(index), y(value)]))}
          pathLength={1}
          fill="none"
          stroke={series.color}
          strokeWidth={compact ? 2 : 3}
        />
      ))}
      {ADMISSIONS_SERIES.map((series) =>
        series.values.map((value, index) => {
          const px = x(index);
          const py = y(value);
          const fromX = first + random() * (last - first);
          const fromY = top + random() * (height - top - bottom);
          return (
            <circle
              key={`${series.name}-${index}`}
              className="admissions-dot"
              cx={px}
              cy={py}
              r={compact ? 3.4 : 5.5}
              fill="#fff"
              stroke={series.color}
              strokeWidth={compact ? 1.8 : 2.4}
              style={
                { "--dx": Math.round(fromX - px), "--dy": Math.round(fromY - py) } as CSSProperties
              }
            />
          );
        }),
      )}
      <g className="admissions-labels">
        {ADMISSIONS_SERIES.map((series) => (
          <g key={series.name} fill={series.color} fontWeight={600}>
            {series.sides.map((side, index) =>
              compact && index % 3 !== 0 ? null : (
                <text
                  key={index}
                  {...place(side, x(index), y(series.values[index]))}
                  stroke="#fff"
                  strokeWidth={compact ? 3 : 4}
                  paintOrder="stroke"
                >
                  {number(series.values[index])}
                </text>
              ),
            )}
            {!compact && (
              <text x={last + 18} y={y(series.values[series.values.length - 1]) + 5} fill="#1c1c1c">
                {series.name}
              </text>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Le graphique Parcoursup du chapitre data : le nuage de points rejoint les vraies valeurs. */
export function AdmissionsChart() {
  return (
    <figure className="story-admissions" data-text-exempt>
      <h3 className="story-admissions-title">{ADMISSIONS_TITLE}</h3>
      <p className="story-admissions-subtitle">{ADMISSIONS_SUBTITLE}</p>
      <ul className="story-admissions-legend" aria-hidden="true">
        {ADMISSIONS_SERIES.map((series) => (
          <li key={series.name}>
            <span style={{ background: series.color }} />
            {series.name}
          </li>
        ))}
      </ul>
      <Plot compact={false} />
      <Plot compact />
      <table className="sr-only">
        <caption>{ADMISSIONS_TITLE} (%)</caption>
        <thead>
          <tr>
            <th scope="col">Filière</th>
            {ADMISSIONS_YEARS.map((year) => (
              <th key={year} scope="col">
                {year}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ADMISSIONS_SERIES.map((series) => (
            <tr key={series.name}>
              <th scope="row">{series.name}</th>
              {series.values.map((value, index) => (
                <td key={index}>{number(value)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        {ADMISSIONS_NOTE}
        <span>{ADMISSIONS_CREDIT}</span>
      </figcaption>
    </figure>
  );
}
