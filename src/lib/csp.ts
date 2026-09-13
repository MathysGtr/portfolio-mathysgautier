const SUPABASE_ORIGIN = "https://onzpbltcttdgsiiyqlwj.supabase.co";
const SUPABASE_WS = "wss://onzpbltcttdgsiiyqlwj.supabase.co";

const IS_DEV = import.meta.env.DEV;

/** Domaines de scripts tiers explicitement autorisés (plus de `https:` générique). */
const SCRIPT_HOSTS = [
  "https://www.instagram.com",
  "https://*.instagram.com",
  "https://*.cdninstagram.com",
  "https://datawrapper.dwcdn.net",
  "https://static.cloudflareinsights.com",
  "https://cloudflareinsights.com",
].join(" ");

/** Génère un nonce aléatoire (base64) pour la requête courante. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * CSP stricte : plus d'`unsafe-inline` ni d'`unsafe-eval` pour les scripts.
 * Les scripts et feuilles de style inline sont autorisés par nonce (injecté à la volée
 * dans le HTML par `src/server.ts`), et `strict-dynamic` laisse les scripts de confiance
 * (Instagram, Datawrapper, Cloudflare) charger leurs propres dépendances.
 * `style-src-attr 'unsafe-inline'` reste nécessaire : React applique les props `style` en
 * attributs inline, qui ne peuvent pas porter de nonce.
 */
export function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${SCRIPT_HOSTS} ${IS_DEV ? "'unsafe-eval' " : ""}`.trim(),
    // Certaines feuilles inline sont injectées à l'exécution par des libs (Sonner, Vite en dev)
    // sans pouvoir porter de nonce : `unsafe-inline` reste nécessaire pour les styles.
    // Le risque est limité (pas d'exécution de script) et `script-src` reste strict.
    "style-src 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    `media-src 'self' data: blob: ${SUPABASE_ORIGIN}`,
    `connect-src 'self' ${SUPABASE_ORIGIN} ${SUPABASE_WS} https://static.cloudflareinsights.com https://cloudflareinsights.com https://www.instagram.com https://*.instagram.com https://*.cdninstagram.com https://datawrapper.dwcdn.net${IS_DEV ? " ws: http://localhost:*" : ""}`,
    "frame-src 'self' https://www.instagram.com https://datawrapper.dwcdn.net https://open.spotify.com https://podcasts.apple.com https://embed.podcasts.apple.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** Ajoute l'attribut `nonce` à toutes les balises <script>/<style> inline du document. */
export function injectNonce(html: string, nonce: string): string {
  return html.replace(/<(script|style)(\s[^>]*)?>/gi, (match, tag: string, attrs = "") => {
    if (/\snonce=/i.test(attrs)) return match;
    return `<${tag} nonce="${nonce}"${attrs}>`;
  });
}
