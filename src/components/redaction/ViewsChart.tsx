import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type ViewsPoint = { label: string; count: number };

/** Histogramme des vues — isolé pour charger recharts uniquement à l'ouverture. */
export default function ViewsChart({ series, interval }: { series: ViewsPoint[]; interval: number }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={interval} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
        <Tooltip labelFormatter={(l) => `${l}`} formatter={(v) => [`${v ?? 0}`, "vues"]} />
        <Bar dataKey="count" fill="var(--copper)" radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
