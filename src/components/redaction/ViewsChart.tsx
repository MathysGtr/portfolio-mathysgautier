import { useEffect, useRef, useState } from "react";
import { viewsScale, type ViewsPoint } from "@/lib/views-chart";

export type { ViewsPoint } from "@/lib/views-chart";

/** Loaded only when statistics open; SVG dimensions follow the available space. */
export default function ViewsChart({ series, interval }: { series: ViewsPoint[]; interval: number }) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 600, height: 288 });
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.width <= 0 || entry.contentRect.height <= 0) return;
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { width, height } = size;
  const left = 40;
  const top = 8;
  const plotWidth = Math.max(1, width - left - 8);
  const plotHeight = Math.max(1, height - top - 28);
  const bottom = top + plotHeight;
  const slot = plotWidth / Math.max(1, series.length);
  const barWidth = slot * 0.8;
  const { ceiling, ticks } = viewsScale(series);
  const point = active === null ? undefined : series[active];
  const tooltipWidth = 140;
  const tooltipX = active === null ? 0 : Math.max(left, Math.min(width - tooltipWidth - 8, left + (active + 0.5) * slot - tooltipWidth / 2));
  const tooltipY = point ? Math.max(top, bottom - (point.count / ceiling) * plotHeight - 60) : top;
  // Reduce label density on narrow screens, without scaling down text.
  const labelEvery = Math.max(interval + 1, Math.ceil(48 / slot));

  return (
    <div ref={container} className="h-full w-full min-w-0">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="Histogramme des vues"
        className="overflow-hidden text-muted-foreground"
        onPointerLeave={() => setActive(null)}
      >
        {ticks.map((tick) => {
          const y = bottom - (tick / ceiling) * plotHeight;
          return (
            <g key={tick}>
              <line x1={left} x2={left + plotWidth} y1={y} y2={y} stroke="currentColor" strokeDasharray="3 3" opacity={0.3} />
              <text x={left - 8} y={y} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="currentColor">{tick}</text>
            </g>
          );
        })}
        <line x1={left} x2={left + plotWidth} y1={bottom} y2={bottom} stroke="currentColor" />
        <line x1={left} x2={left} y1={top} y2={bottom} stroke="currentColor" />
        {series.map((item, index) => {
          const x = left + index * slot;
          const barHeight = (item.count / ceiling) * plotHeight;
          return (
            <g key={`${item.label}-${index}`}>
              <rect x={x + (slot - barWidth) / 2} y={bottom - barHeight} width={barWidth} height={barHeight} rx={2} fill="currentColor" className="text-ocean" />
              <rect
                x={x} y={top} width={slot} height={plotHeight}
                fill="none" pointerEvents="all" tabIndex={0}
                role="img" aria-label={`${item.label} : ${item.count} vues`}
                className="outline-none focus:stroke-ring"
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
              >
                <title>{item.label} : {item.count} vues</title>
              </rect>
              {index % labelEvery === 0 && (
                <text x={x + slot / 2} y={bottom + 18} textAnchor="middle" fontSize={11} fill="currentColor">{item.label}</text>
              )}
            </g>
          );
        })}
        {point && (
          <g role="tooltip" pointerEvents="none">
            <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height={52} rx={4} fill="currentColor" className="text-popover stroke-border" />
            <text x={tooltipX + 10} y={tooltipY + 19} fontSize={12} fill="currentColor" className="text-popover-foreground">{point.label}</text>
            <text x={tooltipX + 10} y={tooltipY + 39} fontSize={12} fill="currentColor" className="text-ocean">{point.count} vues</text>
          </g>
        )}
      </svg>
    </div>
  );
}
