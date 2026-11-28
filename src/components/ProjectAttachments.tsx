import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizeDatawrapperUrl, normalizeSiteUrl } from "@/components/redaction/sections/shared";

export interface ProjectAttachment {
  kind?: "chart" | "site";
  url: string;
  title?: string;
  aria_label?: string;
  ariaLabel?: string;
  height?: number;
  caption?: string;
}

export function ProjectAttachments({ charts, title }: { charts: ProjectAttachment[]; title: string }) {
  return (
    <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
      {charts.map((chart, i) => {
        const isSite = chart.kind === "site";
        const url = isSite ? normalizeSiteUrl(chart.url) : normalizeDatawrapperUrl(chart.url);
        if (!url) return null;
        const label = chart.title || title;
        return (
          <figure key={`${url}-${i}`} className={`liquid-glass rounded-2xl p-3 ${isSite ? "lg:col-span-2" : ""}`}>
            <div className="mb-3 flex justify-end">
              <Button asChild variant="ghost" size="sm">
                <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir ${label} dans un nouvel onglet`}>
                  <ExternalLink aria-hidden="true" />
                  {isSite ? "Ouvrir le site" : "Voir le graphique"}
                </a>
              </Button>
            </div>
            <iframe
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
              title={label}
              aria-label={chart.aria_label ?? chart.ariaLabel ?? label}
              src={url}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              scrolling={isSite ? "auto" : "no"}
              className="w-full border-0 bg-background"
              height={chart.height ?? (isSite ? 600 : 420)}
              data-external="1"
            />
            {chart.caption && <figcaption className="mt-2 px-2 text-xs text-muted-foreground">{chart.caption}</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}