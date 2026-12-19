const FILE_RE = /^[0-9a-f-]{36}\.(webp|mp4|webm|mov)$/i;

export function mediaNotFound(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "cache-control": "no-store", "x-robots-tag": "noindex, noimageindex" },
  });
}

function publicBackendHeaders(publishableKey: string): Headers {
  const headers = new Headers({ apikey: publishableKey });
  // Legacy public keys are JWTs; opaque public keys must not be sent as bearer tokens.
  if (!publishableKey.startsWith("sb_")) headers.set("authorization", `Bearer ${publishableKey}`);
  return headers;
}

async function isPublishedMedia(
  request: Request,
  file: string,
  backendUrl: string,
  publishableKey: string,
  fetchBackend: typeof fetch,
): Promise<boolean> {
  const headers = publicBackendHeaders(publishableKey);
  headers.set("content-type", "application/json");
  const permission = await fetchBackend(`${backendUrl.replace(/\/$/, "")}/rest/v1/rpc/is_public_media`, {
    method: "POST",
    headers,
    body: JSON.stringify({ media_name: file }),
    redirect: "manual",
    cache: "no-store",
    signal: request.signal,
  });
  if (!permission.ok) {
    await permission.body?.cancel();
    return false;
  }
  const allowed: unknown = await permission.json();
  return allowed === true;
}

/** Authorize against published content before contacting storage; never issue a public bearer link. */
export async function servePublicMedia(
  request: Request,
  file: string,
  backendUrl: string,
  publishableKey: string,
  fetchBackend: typeof fetch = fetch,
): Promise<Response> {
  if (!FILE_RE.test(file)) return mediaNotFound();

  try {
    if (!(await isPublishedMedia(request, file, backendUrl, publishableKey, fetchBackend))) return mediaNotFound();

    const headers = publicBackendHeaders(publishableKey);
    const range = request.headers.get("range");
    if (range) headers.set("range", range);
    const upstream = await fetchBackend(
      `${backendUrl.replace(/\/$/, "")}/storage/v1/object/authenticated/article-images/${file}`,
      { method: request.method === "HEAD" ? "HEAD" : "GET", headers, redirect: "manual", cache: "no-store", signal: request.signal },
    );
    if (!upstream.ok && upstream.status !== 416) {
      await upstream.body?.cancel();
      return mediaNotFound();
    }
    // Do not forward storage links, cookies, cache validators or error details.
    // A visitor's own browser may reuse the file for five minutes; shared caches never store it,
    // and every request that reaches the server checks publication again.
    const responseHeaders = new Headers({
      "cache-control": "private, max-age=300",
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
