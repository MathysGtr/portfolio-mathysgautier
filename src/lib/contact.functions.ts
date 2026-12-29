import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { contactSchema, type ContactInput } from "@/lib/contact-validation";

/** Enregistre un message du formulaire de contact ; il se lit ensuite dans /redaction. */
export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator((data: ContactInput & { website?: string }) => ({
    ...contactSchema.parse(data),
    website: String(data.website ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    // Seuls les robots remplissent le champ caché : on répond « envoyé » sans rien enregistrer.
    if (data.website) return { ok: true as const };

    const { allowRequest } = await import("@/lib/rate-limit.server");
    const allowed = await allowRequest("contact", getRequest(), {
      limit: 3,
      windowSeconds: 600,
      failClosed: true,
    });
    if (!allowed) return { ok: false as const, reason: "rate" as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_messages").insert({
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      outlet: data.outlet || null,
      deadline: data.deadline || null,
      subject: data.subject === "Autre" ? data.subject_other : data.subject,
      message: data.message,
    });
    if (error) {
      console.error("contact_messages insert failed", error.message);
      return { ok: false as const, reason: "server" as const };
    }
    return { ok: true as const };
  });
