import { createFileRoute } from "@tanstack/react-router";

import { allowRequest, tooManyRequests } from "@/lib/rate-limit.server";

const BUCKET = "article-images";
const FILE_RE = /^[0-9a-f-]{36}\.(webp|mp4|webm|mov)$/i;
/** Lien de stockage éphémère : dépublier un contenu coupe l'accès en quelques minutes. */
const SIGNED_TTL = 60 * 10;

const notFound = () =>
  new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

export const Route = createFileRoute("/api/public/media/$file")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!(await allowRequest("media", request, { limit: 300 }))) return tooManyRequests();
        const file = params.file;
        if (!FILE_RE.test(file)) return notFound();

        const url = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
        const key =
          process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        if (!url || !key) return notFound();
        const { createClient } = await import("@supabase/supabase-js");
        // Clé publique : la règle de stockage n'autorise que les médias de contenus publiés.
        const sb = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(file, SIGNED_TTL);
        if (error || !data?.signedUrl) return notFound();

        return new Response(null, {
          status: 302,
          headers: {
            location: data.signedUrl,
            "cache-control": "public, max-age=300",
            "x-robots-tag": "noindex, noimageindex",
          },
        });
      },
    },
  },
});
