import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarIcon, Check, Copy } from "lucide-react";
import { z } from "zod";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { contactSchema, SUBJECT_OPTIONS } from "@/lib/contact-validation";
import { sendContactMessage } from "@/lib/contact.functions";
import { ContactIntro, ContactTopics } from "@/components/ContactParts";

export const Route = createFileRoute("/contact")({
  validateSearch: z.object({ subject: z.string().optional() }),
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Contact — Mathys Gautier" },
      {
        name: "description",
        content:
          "Contactez Mathys Gautier pour des idées de reportages, des propositions de pige, des collaborations data, des interviews ou des questions sur ses travaux.",
      },
      { name: "robots", content: "noimageindex" },
      { property: "og:title", content: "Contact — Mathys Gautier" },

      {
        property: "og:description",
        content:
          "Contactez Mathys Gautier pour des idées de reportages, des propositions de pige, des collaborations data, des interviews ou des questions sur ses travaux.",
      },
      { property: "og:url", content: "https://mathysgautier.com/contact" },
    ],
    links: [{ rel: "canonical", href: "https://mathysgautier.com/contact" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact — Mathys Gautier",
          description:
            "Contactez Mathys Gautier pour des idées de reportages, des propositions de pige, des collaborations data, des interviews ou des questions sur ses travaux.",
          url: "https://mathysgautier.com/contact",
          isPartOf: {
            "@type": "WebSite",
            name: "Mathys Gautier",
            url: "https://mathysgautier.com",
          },
          about: {
            "@type": "Person",
            name: "Mathys Gautier",
            jobTitle: "Journaliste",
            url: "https://mathysgautier.com",
            sameAs: ["https://www.linkedin.com/in/mathys-gautier"],
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Accueil",
              item: "https://mathysgautier.com/",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Contact",
              item: "https://mathysgautier.com/contact",
            },
          ],
        }),
      },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { subject: requestedSubject } = Route.useSearch();
  const initialSubject = SUBJECT_OPTIONS.find((option) => option === requestedSubject) ?? "";
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  useEffect(() => {
    if (copyState !== "copied") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copyState]);
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("mathys.gautier@sciencespo.fr");
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  };
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [subject, setSubject] = useState(initialSubject);
  useEffect(() => {
    setSubject(initialSubject);
  }, [initialSubject]);
  const [otherSubject, setOtherSubject] = useState("");
  const [deadline, setDeadline] = useState<Date>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    message?: string;
    subject?: string;
    subject_other?: string;
    email?: string;
    outlet?: string;
    deadline?: string;
  }>({});
  const [submitError, setSubmitError] = useState("");

  const resetForm = () => {
    setSent(false);
    setIsLoading(false);
    setSubject("");
    setOtherSubject("");
    setDeadline(undefined);
    setCalendarOpen(false);
    setErrors({});
    setSubmitError("");
    const form = document.getElementById("contact-form") as HTMLFormElement | null;
    form?.reset();
  };

  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-8 sm:pb-24">
      <div className="grid gap-10 lg:grid-cols-[1fr_1px_1fr] lg:gap-16">
        <div>
          <ContactIntro>
            <Button
              variant="outline"
              size="icon"
              onClick={copyEmail}
              aria-label="Copier l’adresse"
              title="Copier l’adresse"
            >
              {copyState === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            </Button>
            <span role="status" className="text-xs text-muted-foreground">
              {copyState === "copied"
                ? "Adresse copiée !"
                : copyState === "error"
                  ? "Copie indisponible : sélectionnez l’adresse."
                  : ""}
            </span>
          </ContactIntro>

          <a
            href="https://www.linkedin.com/in/mathys-gautier"
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-6 inline-flex items-center gap-3 rounded-full border border-border bg-background/60 px-4 py-2 text-sm text-foreground/80 backdrop-blur transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-ocean hover:text-ocean hover:shadow-[0_6px_24px_-14px_rgba(25,121,172,0.5)]"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-current text-[#0A66C2] group-hover:text-[#0A66C2]"
            >
              <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .78 0 1.73v20.53C0 23.22.79 24 1.77 24h20.44c.98 0 1.78-.78 1.78-1.74V1.73C24 .78 23.2 0 22.22 0z" />
            </svg>
            <span>Me suivre sur LinkedIn</span>
          </a>

          <div className="mt-10 max-w-md space-y-4 text-sm leading-relaxed text-muted-foreground">
            <ContactTopics />
            <p>
              Avant de me contacter, vous pouvez parcourir{" "}
              <Link to="/portfolio" className="text-ocean underline underline-offset-4">
                mes réalisations journalistiques
              </Link>
              , mes{" "}
              <Link to="/dataviz" className="text-ocean underline underline-offset-4">
                visualisations de données
              </Link>{" "}
              ou{" "}
              <Link to="/parcours" className="text-ocean underline underline-offset-4">
                mon parcours professionnel
              </Link>
              . Le formulaire ci-contre me transmet directement votre message, sans passer par votre messagerie.
            </p>
          </div>
        </div>

        {/* Séparateur : trait horizontal en mobile, vertical en desktop */}
        <div className="h-px w-full bg-border lg:h-full lg:w-px" aria-hidden />

        <form
          id="contact-form"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (isLoading) return;
            setSubmitError("");
            const formData = new FormData(e.currentTarget);
            const read = (key: string) => String(formData.get(key) ?? "").trim();

            const result = contactSchema.safeParse({
              name: read("name"),
              email: read("email"),
              phone: read("phone"),
              outlet: read("outlet"),
              deadline: read("deadline"),
              subject: read("subject"),
              subject_other: read("subject_other"),
              message: read("message"),
            });
            if (!result.success) {
              const fields = result.error.flatten().fieldErrors;
              const nextErrors: typeof errors = {};
              for (const key of [
                "name",
                "email",
                "phone",
                "outlet",
                "deadline",
                "message",
                "subject",
                "subject_other",
              ] as const) {
                const error = fields[key]?.[0];
                if (error) nextErrors[key] = error;
              }
              setErrors(nextErrors);
              return;
            }
            setErrors({});
            setIsLoading(true);
            try {
              const response = await sendContactMessage({
                data: { ...result.data, website: read("website") },
              });
              if (response.ok) setSent(true);
              else if (response.reason === "rate")
                setSubmitError("Trop d’envois en peu de temps. Réessayez dans quelques minutes.");
              else setSubmitError("L’envoi a échoué. Réessayez dans un instant.");
            } catch {
              setSubmitError("L’envoi a échoué. Réessayez dans un instant.");
            } finally {
              setIsLoading(false);
            }
          }}
          className="relative rounded-3xl border border-border bg-background p-8 shadow-[0_20px_60px_-30px_rgba(28,42,63,0.25)] sm:p-10"
        >
          <div className="space-y-6">
            <Field label="Nom et prénom" name="name" type="text" required maxLength={100} error={errors.name} />
            <Field
              label="Rédaction ou média (facultatif)"
              name="outlet"
              type="text"
              maxLength={120}
              error={errors.outlet}
            />
            <Field label="E-mail" name="email" type="email" inputMode="email" maxLength={254} error={errors.email} />
            <Field
              label="Téléphone (si vous préférez être rappelé)"
              name="phone"
              type="tel"
              inputMode="tel"
              pattern="[\d\s\-\.\+\(\)]{7,}"
              maxLength={30}
              error={errors.phone}
            />

            <div>
              <label className="eyebrow" htmlFor="subject">
                Objet <RequiredMark />
              </label>
              <select
                id="subject"
                name="subject"
                required
                aria-label="Objet du message"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none transition-all duration-200 focus:border-foreground focus-visible:ring-2 focus-visible:ring-ring"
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
              {errors.subject && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {errors.subject}
                </p>
              )}
            </div>
            {subject === "Autre" && (
              <Field
                label="Précisez"
                name="subject_other"
                type="text"
                required
                maxLength={150}
                error={errors.subject_other}
                value={otherSubject}
                onChange={(e) => setOtherSubject(e.target.value)}
              />
            )}
            <div>
              <label className="eyebrow" htmlFor="deadline-picker">Échéance (facultatif)</label>
              <input type="hidden" name="deadline" value={deadline ? format(deadline, "yyyy-MM-dd") : ""} />
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="deadline-picker"
                    type="button"
                    variant="outline"
                    aria-label="Échéance (facultatif)"
                    aria-invalid={Boolean(errors.deadline)}
                    className="mt-2 w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon aria-hidden="true" />
                    <span className={deadline ? "" : "text-muted-foreground"}>
                      {deadline ? format(deadline, "PPP", { locale: fr }) : "Choisir une date…"}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                  <Calendar
                    mode="single"
                    locale={fr}
                    selected={deadline}
                    onSelect={(date) => {
                      setDeadline(date);
                      setCalendarOpen(false);
                    }}
                    autoFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
              {errors.deadline && <p role="alert" className="mt-2 text-xs text-destructive">{errors.deadline}</p>}
            </div>
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
              <label htmlFor="website">Ne pas remplir</label>
              <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            <div>
              <label className="eyebrow" htmlFor="message">
                Message <RequiredMark />
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                maxLength={3000}
                aria-invalid={Boolean(errors.message)}
                className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none transition-all duration-200 focus:border-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
              {errors.message && <p className="mt-2 text-xs text-red-500">{errors.message}</p>}
            </div>
            <Button
              type="submit"
              isLoading={isLoading}
              className="w-full rounded-full bg-ocean px-6 py-3 text-sm text-paper hover:bg-ocean-700"
            >
              Envoyer
            </Button>
            {submitError && (
              <p role="alert" className="text-sm text-destructive">
                {submitError}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Vos informations servent uniquement à vous répondre. Les messages de plus de 12 mois sont supprimés lors de l’ouverture de la Rédaction.{" "}
              <Link to="/confidentialite" className="underline underline-offset-4">
                Confidentialité
              </Link>
            </p>
          </div>

          {sent && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/95 p-8 backdrop-blur-sm animate-in fade-in duration-300">
              <div className="max-w-sm rounded-2xl border border-border bg-background p-10 text-center shadow-lg">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ocean/10 text-ocean">
                  <Check className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="mt-6 space-y-6 text-center text-sm text-muted-foreground">
                  <p role="status" className="font-serif text-base font-semibold text-foreground">
                    Message envoyé
                  </p>
                  <p>Je vous recontacterai d’ici peu !</p>
                </div>
                <div className="mt-10 flex flex-col items-center gap-5">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="nav-link inline-flex items-center gap-2 text-sm micro-interactive active:scale-95"
                  >
                    Envoyer un autre message
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ to: "/" })}
                    className="text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground micro-interactive active:scale-95"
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
  return <span className="ml-0.5 text-ocean">*</span>;
}

function Field({
  label,
  name,
  type,
  inputMode,
  pattern,
  required,
  value,
  onChange,
  error,
  maxLength,
}: {
  label: string;
  name: string;
  type: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  pattern?: string;
  required?: boolean;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  maxLength?: number;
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
        inputMode={inputMode}
        pattern={pattern}
        required={required}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        value={value}
        onChange={onChange}
        className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none transition-all duration-200 focus:border-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}
