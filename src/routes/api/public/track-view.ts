import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { allowRequest, tooManyRequests } from "@/lib/rate-limit.server";

const payloadSchema = z.object({
  contentId: z.string().uuid(),
  contentType: z.enum(["article", "instagram", "podcast"]),
});

export const Route = createFileRoute("/api/public/track-view")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // 100 requêtes / minute / IP.
        if (!(await allowRequest("track-view", request, { failClosed: true }))) return tooManyRequests();

        let parsed: z.infer<typeof payloadSchema>;
        try {
          parsed = payloadSchema.parse(await request.json());
        } catch {
          return new Response(JSON.stringify({ error: "Requête invalide" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // On n'enregistre une vue que pour un contenu réellement publié :
        // un identifiant inventé ne peut donc pas gonfler les compteurs.
        const table = {
          article: "articles",
          instagram: "instagram_posts",
          podcast: "podcast_episodes",
        }[parsed.contentType] as "articles" | "instagram_posts" | "podcast_episodes";

        const { data: content } = await supabaseAdmin
          .from(table)
          .select("id")
          .eq("id", parsed.contentId)
          .eq("is_published", true)
          .maybeSingle();

        if (!content) {
          return new Response(JSON.stringify({ error: "Contenu introuvable" }), {
            status: 404,
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          });
        }

        const { error } = await supabaseAdmin
          .from("content_views")
          .insert({ content_id: parsed.contentId, content_type: parsed.contentType });

        if (error) {
          return new Response(JSON.stringify({ error: "Enregistrement impossible" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      },
    },
  },
});
