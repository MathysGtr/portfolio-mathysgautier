import { useState, type IframeHTMLAttributes } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { externalUrl } from "@/lib/external-content";

/** No third-party connection until this specific content is requested. */
export function ExternalFrame({ src = "", title = "Contenu externe", height = 420, ...props }: IframeHTMLAttributes<HTMLIFrameElement>) {
  const [activatedUrl, setActivatedUrl] = useState<string | null>(null);
  const safeUrl = externalUrl(src);
  if (!safeUrl) return null;
  if (activatedUrl !== safeUrl) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-4 border border-border bg-background px-6 text-center" style={{ minHeight: height }}>
        <p className="font-serif text-xl">{title}</p>
        <p className="max-w-sm text-xs text-muted-foreground">Ce contenu est hébergé par {new URL(safeUrl).hostname}. Son affichage vous connecte à ce service.</p>
        <Button type="button" variant="outline" onClick={() => setActivatedUrl(safeUrl)}>
          <Play aria-hidden="true" /> Afficher le contenu
        </Button>
      </div>
    );
  }
  return <iframe {...props} src={safeUrl} title={title} height={height} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" />;
}