import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Mathys Gautier" },
      {
        name: "description",
        content:
          "Écrire à Mathys Gautier : propositions de reportage, collaborations, interviews.",
      },
      { property: "og:title", content: "Contact — Mathys Gautier" },
      {
        property: "og:description",
        content: "Prendre contact pour un reportage ou une collaboration.",
      },
    ],
  }),
  component: Contact,
});

const SUBJECT_OPTIONS = [
  "Idée de reportage",
  "Proposition de pige",
  "Proposition de collaboration sur un sujet data",
  "Question ou remarque",
  "Autre",
];

function Contact() {
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [otherSubject, setOtherSubject] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});

  const resetForm = () => {
    setSent(false);
    setSubmitError(null);
    setSubject("");
    setOtherSubject("");
    setErrors({});
    const form = document.getElementById("contact-form") as HTMLFormElement | null;
    form?.reset();
  };

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-24">
      <div className="grid gap-16 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="eyebrow">Contact</p>
          <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">
            Une piste, <em className="text-muted-foreground">une idée,</em> un projet&nbsp;?
          </h1>
          <p className="mt-6 max-w-md text-muted-foreground">
            J’accueille avec attention les propositions de collaboration, de
            reportage ou d’interview. La discrétion est garantie pour toute prise
            de contact liée à une enquête.
          </p>

          <h2 className="mt-12 font-serif text-3xl">Formulaire de contact</h2>
        </div>

        <form
          id="contact-form"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const name = String(formData.get("name") ?? "").trim();
            const email = String(formData.get("email") ?? "").trim();
            const phone = String(formData.get("phone") ?? "").trim();
            const subjectValue = String(formData.get("subject") ?? "");
            const subjectOther = String(formData.get("subject_other") ?? "").trim();
            const message = String(formData.get("message") ?? "").trim();

            const newErrors: { name?: string; email?: string; message?: string } = {};
            if (name.length === 0) {
              newErrors.name = "Veuillez saisir votre nom et prénom.";
            }
            if (!validateEmail(email)) {
              newErrors.email = "Veuillez saisir une adresse courriel valide.";
            }
            if (message.length <= 30) {
              newErrors.message = "Le message doit contenir plus de 30 caractères.";
            }

            setErrors(newErrors);
            if (Object.keys(newErrors).length > 0) return;

            const finalSubject =
              subjectValue === "Autre" && subjectOther
                ? subjectOther
                : subjectValue;

            setSubmitting(true);
            setSubmitError(null);
            const { error } = await supabase.from("contact_messages").insert({
              name,
              email,
              phone: phone || null,
              subject: finalSubject,
              message,
            });
            setSubmitting(false);

            if (error) {
              setSubmitError(
                "Impossible d'envoyer le message pour le moment. Merci de réessayer dans un instant.",
              );
              return;
            }
            setSent(true);
          }}
          className="relative border border-border bg-background p-8 sm:p-10"
        >
          <div className="space-y-6">
            <Field
              label="Nom et prénom"
              name="name"
              type="text"
              required
              error={errors.name}
            />
            <Field
              label="Courriel"
              name="email"
              type="email"
              required
              error={errors.email}
            />
            <Field label="Téléphone" name="phone" type="tel" />
            <div>
              <label className="eyebrow" htmlFor="subject">
                Objet <RequiredMark />
              </label>
              <select
                id="subject"
                name="subject"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none focus:border-foreground"
              >
                <option value="" disabled>
                  Choisir une raison…
                </option>
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            {subject === "Autre" && (
              <Field
                label="Précisez"
                name="subject_other"
                type="text"
                required
                value={otherSubject}
                onChange={(e) => setOtherSubject(e.target.value)}
              />
            )}
            <div>
              <label className="eyebrow" htmlFor="message">
                Message <RequiredMark />
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none focus:border-foreground"
              />
              {errors.message && (
                <p className="mt-2 text-xs text-red-500">{errors.message}</p>
              )}
            </div>
            {submitError && (
              <p className="text-sm text-red-500">{submitError}</p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="group inline-flex w-full items-center justify-center gap-3 bg-copper px-6 py-3 text-sm text-paper transition-colors hover:bg-foreground disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Envoi en cours…" : "Envoyer"}
              {!submitting && (
                <span className="transition-transform group-hover:translate-x-1">→</span>
              )}
            </button>
          </div>

          {sent && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/95 p-8 backdrop-blur-sm">
              <div className="max-w-sm border border-border bg-background p-8 text-center shadow-lg">
                <p className="eyebrow">Merci</p>
                <p className="mt-4 font-serif text-2xl leading-snug">
                  Message bien reçu.
                </p>
                <p className="mt-3 text-muted-foreground">
                  Je réponds en général assez vite, sous 2 à 3 jours.
                </p>
                <div className="mt-8 flex flex-col items-center gap-4">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-2 border-b border-foreground pb-1 text-sm"
                  >
                    Envoyer un autre message
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ to: "/" })}
                    className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Revenir à la page d’accueil
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

function RequiredMark() {
  return <span className="ml-0.5 text-muted-foreground">*</span>;
}

function Field({
  label,
  name,
  type,
  required,
  value,
  onChange,
  error,
}: {
  label: string;
  name: string;
  type: string;
  required?: boolean;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
}) {
  return (
    <div>
      <label className="eyebrow" htmlFor={name}>
        {label} {required && <RequiredMark />}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        value={value}
        onChange={onChange}
        className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none focus:border-foreground"
      />
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}

