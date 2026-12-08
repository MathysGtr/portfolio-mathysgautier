import { createFileRoute } from "@tanstack/react-router";

import { allowRequest, tooManyRequests } from "@/lib/rate-limit.server";
import { mediaNotFound, servePublicMedia } from "@/lib/public-media.server";

async function handleMedia(request: Request, file: string): Promise<Response> {
  if (!(await allowRequest("media", request, { limit: 300 }))) return tooManyRequests();
  const url = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return mediaNotFound();
  return servePublicMedia(request, file, url, key);
}

export const Route = createFileRoute("/api/public/media/$file")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleMedia(request, params.file),
      HEAD: ({ request, params }) => handleMedia(request, params.file),
    },
  },
});
