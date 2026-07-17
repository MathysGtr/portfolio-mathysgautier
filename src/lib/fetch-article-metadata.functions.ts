import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ArticleMetadata = {
  title: string | null;
  excerpt: string | null;
  date: string | null;
};

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function pickMeta(html: string, patterns: RegExp[]): string | null {
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) {
      const val = decodeEntities(m[1]).trim();
      if (val) return val;
    }
  }
  return null;
}

function metaContent(property: string, kind: "property" | "name" = "property"): RegExp {
  // <meta property="og:title" content="...">  (in either attribute order)
  const esc = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `<meta[^>]+(?:${kind})=["']${esc}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:${kind})=["']${esc}["']`,
    "i",
  );
}

function firstGroup(html: string, re: RegExp): string | null {
  const m = html.match(re);
  if (!m) return null;
  const val = (m[1] ?? m[2] ?? "").trim();
  return val ? decodeEntities(val) : null;
}

function toIsoDate(raw: string | null): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export const fetchArticleMetadata = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { url: string }) => {
    if (!data || typeof data.url !== "string") throw new Error("URL manquante");
    let parsed: URL;
    try {
      parsed = new URL(data.url);
    } catch {
      throw new Error("URL invalide");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("URL invalide");
    }
    return { url: parsed.toString() };
  })
  .handler(async ({ data }): Promise<ArticleMetadata> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    let html = "";
    try {
      const res = await fetch(data.url, {
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; MathysBot/1.0; +https://mathysgautier.fr)",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      html = await res.text();
    } finally {
      clearTimeout(timeout);
    }

    const head = html.slice(0, 200_000);

    const title =
      firstGroup(head, metaContent("og:title")) ||
      firstGroup(head, metaContent("twitter:title", "name")) ||
      firstGroup(head, /<title[^>]*>([\s\S]*?)<\/title>/i);

    const excerpt =
      firstGroup(head, metaContent("og:description")) ||
      firstGroup(head, metaContent("description", "name")) ||
      firstGroup(head, metaContent("twitter:description", "name"));

    const rawDate =
      firstGroup(head, metaContent("article:published_time")) ||
      firstGroup(head, metaContent("article:published")) ||
      firstGroup(head, metaContent("og:published_time")) ||
      firstGroup(head, metaContent("date", "name")) ||
      firstGroup(head, metaContent("pubdate", "name")) ||
      firstGroup(head, metaContent("publish-date", "name")) ||
      firstGroup(head, metaContent("DC.date.issued", "name")) ||
      firstGroup(head, /<time[^>]+datetime=["']([^"']+)["']/i);

    return {
      title: title ?? null,
      excerpt: excerpt ?? null,
      date: toIsoDate(rawDate),
    };
  });
