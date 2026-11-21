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

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const ref = `/api/public/media/${file}`;
        // Seul un média rattaché à un contenu publié peut être signé.
        const [{ data: article }, { data: highlight }] = await Promise.all([
          supabaseAdmin.from("articles").select("id").eq("image_url", ref).eq("is_published", true).limit(1).maybeSingle(),
          supabaseAdmin.from("highlights").select("id").eq("image_url", ref).eq("is_published", true).limit(1).maybeSingle(),
        ]);
        if (!article && !highlight) return notFound();

        const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(file, SIGNED_TTL);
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
