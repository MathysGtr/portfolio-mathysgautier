import { decodeEditorialText } from "@/lib/editorial-cleanup";
import { createServerFn } from "@tanstack/react-start";
import { requireActiveEditorialSession } from "@/lib/editorial-session.server";
import { assertAllowedMetadataUrl } from "@/lib/metadata-hosts";

const OWNER_USER_ID = "b06ca5ae-8294-4c34-a9f6-67134ce8e4a7";

export type ArticleMetadata = {
  title: string | null;
  excerpt: string | null;
  date: string | null;
};

function toIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

async function assertPublicUrl(rawUrl: string): Promise<void> {
  const { promises: dns } = await import("node:dns");
  const net = await import("node:net");

  const blockList = new net.BlockList();
  // IPv4 private / internal ranges
  blockList.addSubnet("10.0.0.0", 8);
  blockList.addSubnet("172.16.0.0", 12);
  blockList.addSubnet("192.168.0.0", 16);
  blockList.addSubnet("127.0.0.0", 8);
  blockList.addSubnet("169.254.0.0", 16);
  blockList.addSubnet("0.0.0.0", 8);
  blockList.addSubnet("100.64.0.0", 10); // CGNAT
  blockList.addSubnet("192.0.0.0", 24); // IETF protocol assignments
  blockList.addSubnet("198.18.0.0", 15); // benchmarking
  // IPv6 loopback / link-local / unique-local
  blockList.addAddress("::1", "ipv6");
  blockList.addSubnet("fc00::", 7, "ipv6");
  blockList.addSubnet("fe80::", 10, "ipv6");
  // IPv4-mapped IPv6 equivalents of the private ranges above
  blockList.addSubnet("::ffff:10.0.0.0", 104, "ipv6");
  blockList.addSubnet("::ffff:172.16.0.0", 108, "ipv6");
  blockList.addSubnet("::ffff:192.168.0.0", 112, "ipv6");
  blockList.addSubnet("::ffff:127.0.0.0", 104, "ipv6");
  blockList.addSubnet("::ffff:169.254.0.0", 112, "ipv6");
  blockList.addSubnet("::ffff:0.0.0.0", 104, "ipv6");
  blockList.addSubnet("::ffff:100.64.0.0", 106, "ipv6");
  blockList.addSubnet("::ffff:192.0.0.0", 120, "ipv6");
  blockList.addSubnet("::ffff:198.18.0.0", 111, "ipv6");

  const { hostname } = new URL(rawUrl);
  const host = hostname.replace(/^\[|\]$/g, "");

  let addrs: Array<{ address: string; family: number }>;
  const literal = net.isIP(host);
  if (literal) {
    addrs = [{ address: host, family: literal }];
  } else {
    addrs = await dns.lookup(host, { all: true });
  }

  for (const a of addrs) {
    const family: "ipv4" | "ipv6" = a.family === 6 ? "ipv6" : "ipv4";
    if (blockList.check(a.address, family)) {
      throw new Error("URL refusée : adresse interne ou privée");
    }
    // Extra guard: an IPv4 resolution that would still be blocked when
    // expressed as an IPv4-mapped IPv6 address.
    if (family === "ipv4" && blockList.check(`::ffff:${a.address}`, "ipv6")) {
      throw new Error("URL refusée : adresse interne ou privée");
    }
  }
}

async function safeFetchFollowingRedirects(
  startUrl: string,
  init: RequestInit,
  maxRedirects = 5,
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = startUrl;
  for (let i = 0; i <= maxRedirects; i++) {
    // Re-validate DNS + BlockList at every hop (including the initial request)
    // so a redirect to an internal IP cannot bypass the check.
    assertAllowedMetadataUrl(currentUrl);
    await assertPublicUrl(currentUrl);

    const response = await fetch(currentUrl, { ...init, redirect: "manual" });
    const status = response.status;
    if (status >= 300 && status < 400) {
      const location = response.headers.get("location");
      if (!location) return { response, finalUrl: currentUrl };
      const next = new URL(location, currentUrl);
      if (next.protocol !== "https:" || (next.port && next.port !== "443") || next.username) {
        throw new Error("Redirection non autorisée");
      }
      currentUrl = next.toString();
      continue;
    }
    return { response, finalUrl: currentUrl };
  }
  throw new Error("Trop de redirections");
}

/** Metadata sits in the <head>: stop reading once the cap is reached so a huge page cannot exhaust memory. */
const MAX_HTML_BYTES = 1_000_000;

async function readCapped(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  let received = 0;
  while (received < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    text += decoder.decode(value, { stream: true });
  }
  if (received >= maxBytes) await reader.cancel().catch(() => undefined);
  return text + decoder.decode();
}

export const fetchArticleMetadata = createServerFn({ method: "POST" })
  .middleware([requireActiveEditorialSession])
  .inputValidator((data: { url: string }) => {
    if (!data || typeof data.url !== "string") throw new Error("URL manquante");
    let parsed: URL;
    try {
      parsed = new URL(data.url);
    } catch {
      throw new Error("URL invalide");
    }
    if (parsed.protocol !== "https:") throw new Error("URL invalide : https requis");
    if (parsed.username || parsed.password) throw new Error("URL invalide");
    if (parsed.port && parsed.port !== "443") throw new Error("Port non autorisé");
    assertAllowedMetadataUrl(parsed.toString());
    return { url: parsed.toString() };
  })
  .handler(async ({ data, context }): Promise<ArticleMetadata> => {
    // Réservé au compte rédaction : aucun autre utilisateur ne peut déclencher de requête sortante.
    if (context.userId !== OWNER_USER_ID) throw new Error("Accès refusé");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    let html = "";
    let finalUrl = data.url;
    try {
      const { response, finalUrl: resolvedUrl } = await safeFetchFollowingRedirects(data.url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MathysBot/1.0; +https://mathysgautier.com)",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      finalUrl = resolvedUrl;
      html = await readCapped(response, MAX_HTML_BYTES);
    } finally {
      clearTimeout(timeout);
    }

    // Lightweight meta extraction — metascraper pulls in `re2` (native binding)
    // which cannot run on the Cloudflare Workers runtime.
    void finalUrl;

    const decode = decodeEditorialText;

    const metaContent = (names: string[]): string | null => {
      for (const name of names) {
        const re = new RegExp(
          `<meta[^>]+(?:property|name|itemprop)\\s*=\\s*["']${name}["'][^>]*>`,
          "i",
        );
        const tag = html.match(re)?.[0];
        if (!tag) continue;
        const c = tag.match(/content\s*=\s*["']([^"']*)["']/i)?.[1];
        if (c) return decode(c);
      }
      return null;
    };

    const title =
      metaContent(["og:title", "twitter:title"]) ??
      (() => {
        const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
        return t ? decode(t) : null;
      })();

    const excerpt = metaContent(["og:description", "twitter:description", "description"]);

    const dateRaw =
      metaContent([
        "article:published_time",
        "og:article:published_time",
        "datePublished",
        "date",
        "dc.date",
        "dc.date.issued",
        "pubdate",
      ]) ??
      html.match(/<time[^>]+datetime\s*=\s*["']([^"']+)["']/i)?.[1] ??
      null;

    return {
      title: title ?? null,
      excerpt: excerpt ?? null,
      date: toIsoDate(dateRaw),
    };
  });
