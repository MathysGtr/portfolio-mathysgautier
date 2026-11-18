import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { buildCsp, createNonce, injectNonce } from "./lib/csp";
import { imageIndexingDirective } from "./lib/image-indexing";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/** Assets versionnés (build hashés, polices, images) : cache long et immuable. */
const IMMUTABLE_ASSET = /\.(js|mjs|css|woff2?|ttf|otf|png|jpe?g|webp|avif|gif|svg|ico|mp4|webm)$/i;

/** En-têtes de sécurité appliqués à toutes les réponses (HSTS, anti-clickjacking, isolation). */
const SECURITY_HEADERS: Record<string, string> = {
  "strict-transport-security": "max-age=31536000; includeSubDomains; preload",
  "x-frame-options": "DENY",
  "cross-origin-resource-policy": "same-origin",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), display-capture=(), interest-cohort=()",
  "x-permitted-cross-domain-policies": "none",
  "x-dns-prefetch-control": "off",
};

async function withCspNonce(response: Response): Promise<Response> {
  const contentType = response.headers.get("content-type") ?? "";
  const nonce = createNonce();
  const headers = new Headers(response.headers);
  headers.set("content-security-policy", buildCsp(nonce));

  if (!contentType.includes("text/html")) {
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  // Le HTML est mis en tampon pour pouvoir estampiller chaque balise inline avec le nonce.
  const html = injectNonce(await response.text(), nonce);
  headers.delete("content-length");
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function withResponseHeaders(request: Request, response: Response): Response {
  const { pathname } = new URL(request.url);
  const contentType = response.headers.get("content-type") ?? "";
  const headers = new Headers(response.headers);

  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }

  const imageDirective = imageIndexingDirective(pathname, contentType);
  if (imageDirective) {
    const existing = headers.get("x-robots-tag");
    headers.set("x-robots-tag", existing ? `${existing}, ${imageDirective}` : imageDirective);
  }

  // Espace rédaction : jamais mis en cache (navigateur ni CDN).
  if (pathname === "/redaction" || pathname.startsWith("/redaction/")) {
    headers.set("cache-control", "private, no-store, max-age=0");
    headers.set("pragma", "no-cache");
  } else if (response.status < 400 && !headers.has("cache-control")) {
    const cacheControl = IMMUTABLE_ASSET.test(pathname)
      ? "public, max-age=31536000, immutable"
      : contentType.includes("text/html")
        ? // Le CDN sert la page en cache pendant 60 s, puis continue de la servir
          // (jusqu'à 24 h) le temps de récupérer la version fraîche en arrière-plan.
          "public, max-age=0, s-maxage=60, stale-while-revalidate=86400, must-revalidate"
        : null;
    if (cacheControl) headers.set("cache-control", cacheControl);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return withResponseHeaders(request, await withCspNonce(normalized));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
