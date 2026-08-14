import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { ContentType } from "@/lib/content-views";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Range = "30d" | "1y" | "5y";

const RANGES: { value: Range; label: string }[] = [
  { value: "30d", label: "30 jours" },
  { value: "1y", label: "1 an" },
  { value: "5y", label: "5 ans" },
];

type Point = { key: string; label: string; count: number };

function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

/** Construit les intervalles (jour / semaine / mois) selon la période choisie. */
function buildSeries(dates: string[], range: Range): Point[] {
  const today = startOfDay(new Date());
  const buckets: { key: string; label: string; start: Date; end: Date }[] = [];

  if (range === "30d") {
    for (let i = 29; i >= 0; i--) {
      const start = new Date(today);
      start.setDate(start.getDate() - i);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      buckets.push({
        key: start.toISOString(),
        label: start.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
        start,
        end,
      });
    }
  } else if (range === "1y") {
    // 52 semaines, alignées sur le lundi.
    const monday = new Date(today);
    const dow = (monday.getDay() + 6) % 7;
    monday.setDate(monday.getDate() - dow);
    for (let i = 51; i >= 0; i--) {
      const start = new Date(monday);
      start.setDate(start.getDate() - i * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      buckets.push({
        key: start.toISOString(),
        label: start.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
        start,
        end,
      });
    }
  } else {
    // 60 mois.
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    for (let i = 59; i >= 0; i--) {
      const start = new Date(first.getFullYear(), first.getMonth() - i, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      buckets.push({
        key: start.toISOString(),
        label: start.toLocaleDateString("fr-FR", { month: "2-digit", year: "2-digit" }),
        start,
        end,
      });
    }
  }

  const counts = new Array(buckets.length).fill(0) as number[];
  for (const iso of dates) {
    const t = new Date(iso).getTime();
    for (let i = 0; i < buckets.length; i++) {
      if (t >= buckets[i].start.getTime() && t < buckets[i].end.getTime()) {
        counts[i] += 1;
        break;
      }
    }
  }
  return buckets.map((b, i) => ({ key: b.key, label: b.label, count: counts[i] }));
}

function rangeStart(range: Range): Date {
  const today = startOfDay(new Date());
  const d = new Date(today);
  if (range === "30d") d.setDate(d.getDate() - 29);
  else if (range === "1y") d.setFullYear(d.getFullYear() - 1);
  else d.setFullYear(d.getFullYear() - 5);
  return d;
}

const RANGE_LABEL: Record<Range, string> = {
  "30d": "30 derniers jours (par jour)",
  "1y": "12 derniers mois (par semaine)",
  "5y": "5 dernières années (par mois)",
};

/** Cellule « vues » : total affiché directement, clic pour l'histogramme détaillé. */
export function ContentViewsCell({
  contentType,
  contentId,
  title,
}: {
  contentType: ContentType;
  contentId: string;
  title: string;
}) {
  const [total, setTotal] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<Range>("30d");
  const [series, setSeries] = useState<Point[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { count } = await supabase
        .from("content_views")
        .select("id", { count: "exact", head: true })
        .eq("content_type", contentType)
        .eq("content_id", contentId);
      if (!cancelled) setTotal(count ?? 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [contentType, contentId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error } = await supabase
        .from("content_views")
        .select("viewed_at")
        .eq("content_type", contentType)
        .eq("content_id", contentId)
        .gte("viewed_at", rangeStart(range).toISOString());
      if (cancelled) return;
      setLoading(false);
      if (error) {
        toast.error("Lecture des vues impossible.");
        return;
      }
      setSeries(buildSeries((data ?? []).map((r) => r.viewed_at as string), range));
    })();
    return () => {
      cancelled = true;
    };
  }, [open, range, contentType, contentId]);

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="px-2 font-normal"
        onClick={() => setOpen(true)}
      >
        {total === null ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : total}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Vues — {title}</DialogTitle>
            <DialogDescription>
              {total ?? 0} vue{(total ?? 0) > 1 ? "s" : ""} au total · {RANGE_LABEL[range]}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-2">
            {RANGES.map((r) => (
              <Button
                key={r.value}
                size="sm"
                variant={range === r.value ? "default" : "outline"}
                onClick={() => setRange(r.value)}
              >
                {r.label}
              </Button>
            ))}
          </div>

          <div className="h-72 w-full">
            {loading || !series ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    interval={range === "30d" ? 4 : range === "1y" ? 6 : 5}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
                  <Tooltip
                    labelFormatter={(l) => `${l}`}
                    formatter={(v) => [`${v ?? 0}`, "vues"]}
                  />
                  <Bar dataKey="count" fill="var(--copper)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
