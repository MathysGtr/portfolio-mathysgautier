/**
 * Limitation de débit ad-hoc pour les endpoints publics.
 *
 * Le runtime serverless est sans état : le compteur est donc stocké côté base
 * (fonction `consume_rate_limit`, fenêtre glissante d'une minute).
 */

export type RateLimitOptions = {
  /** Nombre maximum de requêtes autorisées dans la fenêtre. */
  limit?: number;
  /** Durée de la fenêtre, en secondes. */
  windowSeconds?: number;
  /** Writes must stop if the distributed limiter is unavailable. */
  failClosed?: boolean;
};

/**
 * Extrait l'IP du client. Seul `cf-connecting-ip` est retenu : Cloudflare l'écrase
 * toujours avec l'IP réelle, alors que `x-forwarded-for` / `x-real-ip` peuvent être
 * choisis librement par l'appelant (usurpation du compteur d'un autre visiteur).
 */
export function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip")?.trim() || "unknown";
}

export function rateLimitAllows(data: boolean | null, error: unknown, failClosed: boolean): boolean {
  if (error) return !failClosed;
  return failClosed ? data === true : data !== false;
}

/**
 * RGPD : l'adresse IP n'est jamais stockée en clair. On conserve uniquement une
 * empreinte irréversible (SHA-256 salé), purgée automatiquement au bout d'une heure.
 */
async function hashedIp(request: Request): Promise<string> {
  const salt =
    process.env["RATE_LIMIT_SALT"] || process.env["SUPABASE_SERVICE_ROLE_KEY"] || "mg-rate-limit";
  const bytes = new TextEncoder().encode(`${salt}:${clientIp(request)}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

/**
 * Incrémente le compteur pour `scope` + empreinte IP.
 * Renvoie `true` si la requête est autorisée, `false` si la limite est atteinte.
 * En cas d'erreur de base, on laisse passer (fail-open) pour ne pas casser le site.
 */
export async function allowRequest(
  scope: string,
  request: Request,
  { limit = 100, windowSeconds = 60, failClosed = false }: RateLimitOptions = {},
): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rpc = (
      supabaseAdmin.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: boolean | null; error: unknown }>
    ).bind(supabaseAdmin);
    const { data, error } = await rpc("consume_rate_limit", {
      _bucket: `${scope}:${await hashedIp(request)}`,
      _limit: limit,
      _window_seconds: windowSeconds,
    });
    return rateLimitAllows(data, error, failClosed);
  } catch {
    return !failClosed;
  }
}

/** Réponse 429 standardisée. */
export function tooManyRequests(windowSeconds = 60): Response {
  return new Response(JSON.stringify({ error: "Trop de requêtes" }), {
    status: 429,
    headers: {
      "content-type": "application/json",
      "retry-after": String(windowSeconds),
      "cache-control": "no-store",
    },
  });
}
