const FILE_RE = /^[0-9a-f-]{36}\.(webp|mp4|webm|mov)$/i;

export function mediaNotFound(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "cache-control": "no-store", "x-robots-tag": "noindex, noimageindex" },
  });
}

/** Stream through the policy-checked storage endpoint; never issue a public bearer link. */
export async function servePublicMedia(
  request: Request,
  file: string,
  storageUrl: string,
  publishableKey: string,
  fetchMedia: typeof fetch = fetch,
): Promise<Response> {
  if (!FILE_RE.test(file)) return mediaNotFound();
  const headers = new Headers({ apikey: publishableKey });
  // Legacy public keys are JWTs; opaque public keys must not be sent as bearer tokens.
  if (!publishableKey.startsWith("sb_")) headers.set("authorization", `Bearer ${publishableKey}`);
  const range = request.headers.get("range");
  if (range) headers.set("range", range);

  try {
    const upstream = await fetchMedia(
      `${storageUrl.replace(/\/$/, "")}/storage/v1/object/authenticated/article-images/${file}`,
      { method: request.method === "HEAD" ? "HEAD" : "GET", headers, redirect: "manual", cache: "no-store", signal: request.signal },
    );
    if (!upstream.ok && upstream.status !== 416) {
      await upstream.body?.cancel();
      return mediaNotFound();
    }
    // Do not forward storage links, cookies, cache validators or error details.
    const responseHeaders = new Headers({
      "cache-control": "private, no-store, max-age=0",
      "x-robots-tag": "noindex, noimageindex",
      "x-content-type-options": "nosniff",
    });
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    if (upstream.status === 416 || request.method === "HEAD") {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.status, headers: responseHeaders });
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return mediaNotFound();
  }
}