import { ExternalFrame } from "@/components/ExternalFrame";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizeDatawrapperUrl, normalizeSiteUrl } from "@/components/redaction/sections/shared";

export interface ProjectAttachment {
  kind?: "chart" | "site" | "media";
  mediaType?: "image" | "video";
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
        if (chart.kind === "media") return <MediaAttachment key={`${chart.url}-${i}`} chart={chart} fallbackTitle={title} />;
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
            <ExternalFrame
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
/** Photo ou vidéo jointe à un projet, servie par le proxy des médias publiés. */
export function MediaAttachment({ chart, fallbackTitle }: { chart: ProjectAttachment; fallbackTitle: string }) {
  if (!chart.url.startsWith("/api/public/media/")) return null;
  const label = chart.title || fallbackTitle;
  return (
    <figure className="liquid-glass rounded-2xl p-3">
      {chart.mediaType === "video" ? (
        <video src={chart.url} controls playsInline preload="metadata" aria-label={label} className="w-full rounded-xl bg-background" />
      ) : (
        <img src={chart.url} alt={label} loading="lazy" decoding="async" className="w-full rounded-xl object-contain" />
      )}
      {chart.caption && <figcaption className="mt-2 px-2 text-xs text-muted-foreground">{chart.caption}</figcaption>}
    </figure>
  );
}
