import { useState } from "react";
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
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const DAYS = 30;

type Point = { day: string; label: string; count: number };

function buildSeries(dates: string[]): Point[] {
  const buckets = new Map<string, number>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const points: Point[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, 0);
    points.push({
      day: key,
      label: d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
      count: 0,
    });
  }
  for (const iso of dates) {
    const key = new Date(iso).toISOString().slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return points.map((p) => ({ ...p, count: buckets.get(p.day) ?? 0 }));
}

/** Cellule « vues » : comptage à la demande, ouvre un histogramme sur 30 jours. */
export function ArticleViewsCell({
  articleId,
  title,
}: {
  articleId: string;
  title: string;
}) {
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [series, setSeries] = useState<Point[] | null>(null);
  const [open, setOpen] = useState(false);

  async function loadAndOpen() {
    setLoading(true);
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (DAYS - 1));

    const [countRes, rowsRes] = await Promise.all([
      supabase
        .from("article_views")
        .select("id", { count: "exact", head: true })
        .eq("article_id", articleId),
      supabase
        .from("article_views")
        .select("viewed_at")
        .eq("article_id", articleId)
        .gte("viewed_at", since.toISOString()),
    ]);
    setLoading(false);

    if (countRes.error || rowsRes.error) {
      toast.error("Lecture des vues impossible.");
      return;
    }
    setTotal(countRes.count ?? 0);
    setSeries(buildSeries((rowsRes.data ?? []).map((r) => r.viewed_at as string)));
    setOpen(true);
  }

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="px-2 font-normal"
        onClick={loadAndOpen}
        disabled={loading}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : total !== null ? (
          total
        ) : (
          "Compter"
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Vues — {title}</DialogTitle>
            <DialogDescription>
              {total ?? 0} vue{(total ?? 0) > 1 ? "s" : ""} au total · répartition sur les 30
              derniers jours.
            </DialogDescription>
          </DialogHeader>
          <div className="h-72 w-full">
            {series && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
                  <Tooltip
                    labelFormatter={(l) => `Le ${l}`}
                    formatter={(v: number) => [v, "vues"]}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
