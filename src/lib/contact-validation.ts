import { z } from "zod";

export const SUBJECT_OPTIONS = [
  "Idée de reportage", "Proposition de pige",
  "Proposition de collaboration sur un sujet data", "Question ou remarque", "Autre",
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Veuillez saisir votre nom et prénom.").max(100, "Le nom est trop long."),
  phone: z.string().trim().max(30, "Le numéro est trop long.").refine(
    (value) => value === "" || (/^[\d\s.+()\-]+$/.test(value) && value.replace(/\D/g, "").length >= 7),
    "Le numéro doit contenir au moins 7 chiffres.",
  ),
  subject: z.enum(SUBJECT_OPTIONS, { error: "Veuillez choisir un objet." }),
  subject_other: z.string().trim().max(150, "L’objet est trop long."),
  message: z.string().trim().min(31, "Le message doit contenir plus de 30 caractères.").max(3000, "Le message est limité à 3 000 caractères."),
}).superRefine((data, ctx) => {
  if (data.subject === "Autre" && !data.subject_other) {
    ctx.addIssue({ code: "custom", path: ["subject_other"], message: "Veuillez préciser l’objet." });
  }
});

export function contactMailto(data: z.infer<typeof contactSchema>) {
  const valid = contactSchema.parse(data);
  const subject = valid.subject === "Autre" ? valid.subject_other : valid.subject;
  const body = `${valid.message}\n\n—\n${valid.name}${valid.phone ? `\nTél. : ${valid.phone}` : ""}`;
  return `mailto:mathys.gautier@sciencespo.fr?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}