import { z } from "zod";

export const SUBJECT_OPTIONS = [
  "Idée de reportage",
  "Proposition de pige",
  "Proposition de collaboration sur un sujet data",
  "Question ou remarque",
  "Autre",
] as const;

export const contactSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Veuillez saisir votre nom et prénom.")
      .max(100, "Le nom est trop long."),
    email: z
      .string()
      .trim()
      .max(254, "L’adresse e-mail est trop longue.")
      .refine(
        (value) => value === "" || z.email().safeParse(value).success,
        "L’adresse e-mail n’est pas valide.",
      ),
    phone: z
      .string()
      .trim()
      .max(30, "Le numéro est trop long.")
      .refine(
        (value) =>
          value === "" || (/^[\d\s.+()-]+$/.test(value) && value.replace(/\D/g, "").length >= 7),
        "Le numéro doit contenir au moins 7 chiffres.",
      ),
    outlet: z.string().trim().max(120, "Le nom de la rédaction est trop long."),
    deadline: z.string().trim().max(80, "L’échéance est trop longue."),
    subject: z.enum(SUBJECT_OPTIONS, { error: "Veuillez choisir un objet." }),
    subject_other: z.string().trim().max(150, "L’objet est trop long."),
    message: z
      .string()
      .trim()
      .min(31, "Le message doit contenir plus de 30 caractères.")
      .max(3000, "Le message est limité à 3 000 caractères."),
  })
  .superRefine((data, ctx) => {
    if (data.subject === "Autre" && !data.subject_other) {
      ctx.addIssue({
        code: "custom",
        path: ["subject_other"],
        message: "Veuillez préciser l’objet.",
      });
    }
    if (!data.email && !data.phone) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Indiquez un e-mail ou un téléphone pour que je puisse vous répondre.",
      });
    }
  });

export type ContactInput = z.infer<typeof contactSchema>;
