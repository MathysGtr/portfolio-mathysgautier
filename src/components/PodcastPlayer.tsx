import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";

type Ep = { title: string; n: string; apple: string; spotify: string };
let current: (Ep & { src: string }) | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function embedUrl(ep: Ep): string | null {
  try {
    if (ep.spotify) {
      const u = new URL(ep.spotify);
      const m = u.pathname.match(/\/(episode|show)\/([A-Za-z0-9]+)/);
      if ((u.hostname === "open.spotify.com" || u.hostname === "spotify.com") && m)
        return `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`;
    }
    if (ep.apple) {
      const u = new URL(ep.apple);
      if (u.hostname === "podcasts.apple.com") return `https://embed.podcasts.apple.com${u.pathname}${u.search}`;
    }
  } catch {
    /* lien invalide */
  }
  return null;
}

export function playEpisode(ep: Ep): boolean {
  const src = embedUrl(ep);
  if (!src) return false;
  current = { ...ep, src };
  emit();
  return true;
}

export function stopEpisode() {
  current = null;
  emit();
}

export function isPlaying(ep: Ep) {
  return current?.n === ep.n && current?.title === ep.title;
}

export function usePodcastPlayer() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => current,
    () => null,
  );
}

export function PodcastMiniPlayer() {
  const ep = usePodcastPlayer();
  if (!ep || typeof document === "undefined") return null;
  const isSpotify = ep.src.includes("spotify");
  return createPortal(
    <div
      role="region"
      aria-label="Lecteur podcast"
      className="fixed inset-x-3 bottom-20 z-[80] mx-auto max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl md:bottom-6 animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <div className="min-w-0">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.22em] text-ocean">En écoute · {ep.n}</p>
          <p className="truncate font-serif text-base">{ep.title}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          type="button"
          onClick={() => {
            current = null;
            emit();
          }}
          aria-label="Fermer le lecteur"
          className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border hover:bg-secondary"
        >
          ×
        </Button>
      </div>
      <iframe
        key={ep.src}
        src={ep.src}
        title={`Lecteur : ${ep.title}`}
        height={isSpotify ? 152 : 175}
        className="block w-full border-0"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-storage-access-by-user-activation"
        loading="eager"
        referrerPolicy="no-referrer"
      />
    </div>,
    document.body,
  );
}
