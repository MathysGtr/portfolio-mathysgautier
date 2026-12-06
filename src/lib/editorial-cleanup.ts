import { decodeHTML } from "entities";

/** Decode text, never render the result as HTML. */
export function decodeEditorialText(value: string) {
  return decodeHTML(value).trim();
}

/** Keep functional query parameters (e.g. podcast episode IDs). */
export function cleanEditorialUrl(value: string) {
  try {
    const url = new URL(value.trim());
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_/i.test(key) || ["fbclid", "gclid", "msclkid"].includes(key.toLowerCase()) ||
        (url.hostname === "www.leparisien.fr" && key === "ts") ||
        (["x.com", "twitter.com"].includes(url.hostname) && key === "s")) {
        url.searchParams.delete(key);
      }
    }
    return url.toString();
  } catch {
    return value.trim();
  }
}