/** Éléments partagés entre les sections de la rédaction. */
export function Req() {
  return (
    <span className="text-destructive ml-0.5" aria-hidden="true">
      *
    </span>
  );
}

export const DATAWRAPPER_URL_PREFIX = "https://datawrapper.dwcdn.net/";

/** Return the URL if it's a well-formed Datawrapper embed URL, otherwise null. */
export function normalizeDatawrapperUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(DATAWRAPPER_URL_PREFIX)) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "https:") return null;
    if (u.hostname !== "datawrapper.dwcdn.net") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export type Article = {
  id: string;
  title: string;
  excerpt: string | null;
  href: string | null;
  date: string | null;
  outlet: string;
  section: string | null;
  access: string;
  favorite: boolean;
  coauthor: string | null;
  is_published: boolean;
  image_url: string | null;
  image_credit: string | null;
  image_alt: string | null;
  media_type: string;
  image_width: number | null;
  image_height: number | null;
  created_at: string;
  updated_at: string;
};

export type MediaOutlet = {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  place: string | null;
  period: string;
  content_type: string[];

  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type Chart = {
  /** "chart" = iframe Datawrapper (redimensionnée automatiquement) ; "site" = aperçu réactif d'un site web. */
  kind?: "chart" | "site" | "media";
  /** Pour kind = "media" : photo (WebP) ou vidéo compressée. */
  mediaType?: "image" | "video";
  url: string;
  title: string;
  ariaLabel?: string;
  height?: number;
  caption?: string;
};

/** Return the URL if it's a well-formed public https URL, otherwise null. */
export function normalizeSiteUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export type Dataviz = {
  id: string;
  title: string;
  publication_type: string | null;
  date_label: string | null;
  description: string | null;
  tools: string[];
  charts: unknown;
  display_order: number | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export function parseInstagramEmbed(raw: string): string | null {
  if (!raw) return null;
  const m = raw.match(/data-instgrm-permalink\s*=\s*["']([^"']+)["']/i);
  if (!m) return null;
  try {
    const u = new URL(m[1]);
    if (!/(^|\.)instagram\.com$/i.test(u.hostname)) return null;
    return `https://www.instagram.com${u.pathname.replace(/\/+$/, "")}/`;
  } catch {
    return null;
  }
}

/* ---------------- Dataviz ---------------- */

export function parseDatawrapperEmbed(raw: string): Omit<Chart, "caption"> | null {
  if (!raw || !/<iframe/i.test(raw)) return null;
  const iframeMatch = raw.match(/<iframe\b[^>]*>/i);
  if (!iframeMatch) return null;
  const tag = iframeMatch[0];
  const attr = (name: string): string | null => {
    const re = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i");
    const m = tag.match(re);
    return m ? m[1] : null;
  };
  const rawUrl = attr("src");
  const url = normalizeDatawrapperUrl(rawUrl);
  if (!url) return null;
  const title = attr("title") ?? "";
  const ariaLabel = attr("aria-label") ?? undefined;
  const heightRaw = attr("height");
  const height = heightRaw ? Number.parseInt(heightRaw, 10) : undefined;
  return {
    url,
    title,
    ariaLabel,
    height: Number.isFinite(height) ? height : undefined,
  };
}

