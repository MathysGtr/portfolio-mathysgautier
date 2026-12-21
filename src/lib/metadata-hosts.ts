/**
 * Sites the automatic article import may contact. Any other address is refused
 * before a request leaves the server, redirects included.
 */
export const METADATA_ALLOWED_HOSTS = ["leparisien.fr", "citoyens.com"] as const;

export const METADATA_HOST_ERROR = "import automatique indisponible pour ce site";

export function isAllowedMetadataHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return METADATA_ALLOWED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export function assertAllowedMetadataUrl(rawUrl: string): void {
  if (!isAllowedMetadataHost(new URL(rawUrl).hostname)) throw new Error(METADATA_HOST_ERROR);
}
