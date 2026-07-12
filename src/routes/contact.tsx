import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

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
  const [sent, setSent] = useState(false);
  const [subject, setSubject] = useState("");
  const [otherSubject, setOtherSubject] = useState("");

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

          <dl className="mt-12 space-y-6 rule-top pt-8">
            <div>
              <dt className="eyebrow">Courriel</dt>
              <dd className="mt-2 font-serif text-2xl">
                <a
                  href="mailto:mathys.gautier@sciencespo.fr"
                  className="border-b border-foreground/30 pb-0.5 hover:border-foreground"
                >
                  mathys.gautier@sciencespo.fr
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="border border-border bg-background p-8 sm:p-10"
        >
          {sent ? (
            <div className="flex h-full min-h-[300px] flex-col items-start justify-center">
              <p className="eyebrow">Merci</p>
              <p className="mt-4 font-serif text-3xl leading-snug">
                Message reçu. <br />
                <span className="italic text-muted-foreground">
                  Je vous réponds sous 48&nbsp;heures.
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setSubject("");
                  setOtherSubject("");
                }}
                className="mt-8 border-b border-foreground pb-1 text-sm"
              >
                Envoyer un autre message
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <Field label="Nom et prénom" name="name" type="text" required />
              <Field label="Courriel" name="email" type="email" required />
              <Field label="Téléphone" name="phone" type="tel" />
              <div>
                <label className="eyebrow" htmlFor="subject">
                  Objet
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
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={5}
                  className="mt-2 w-full border-0 border-b border-border bg-transparent py-2 text-sm outline-none focus:border-foreground"
                />
              </div>
              <button
                type="submit"
                className="group inline-flex w-full items-center justify-center gap-3 border border-foreground bg-foreground px-6 py-3 text-sm text-background transition-colors hover:bg-background hover:text-foreground"
              >
                Envoyer
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

function Field({
  label,
  name,
  type,
  required,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type: string;
  required?: boolean;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div>
      <label className="eyebrow" htmlFor={name}>
        {label}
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
    </div>
  );
}
