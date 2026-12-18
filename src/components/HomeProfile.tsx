import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import identiteUrl from "@/assets/portrait-637w.webp";
import identite2xUrl from "@/assets/portrait-1274w.webp";
import { HomeHighlights } from "@/components/HomeHighlights";

/* Parties du profil de l'accueil, partagées avec /recit : aucun texte n'est ressaisi ailleurs. */

export function ProfileEyebrow() {
  return (
          <p className="eyebrow uppercase text-ocean mb-12">Datajournaliste en devenir</p>
  );
}

/** `wrap` lets /recit animate the words; the text itself is only written here. */
export function ProfileTitle({ wrap }: { wrap?: (children: ReactNode) => ReactNode } = {}) {
  const content = (
          <>
            Fouiller et croiser <br />
            <span className="italic text-ocean">les données,</span>
            <br />
            pour décrypter le réel.
          </>
  );
  return (
          <h1 className="mt-12 font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            {wrap ? wrap(content) : content}
          </h1>
  );
}

/** The profile paragraph, written once; /recit wraps parts of it without changing it. */
export const PROFILE_INTRO =
  "Actuellement en master à l’École de Journalisme de Sciences Po Paris, doublement diplômé en sciences sociales (Sciences Po) et en mathématiques (Université Paris Cité), je me spécialise progressivement dans le datajournalisme en me formant à l’investigation, l’OSINT et l’analyse de données.";

export function ProfileIntro({ render }: { render?: (text: string) => ReactNode } = {}) {
  return (
          <p className="mt-16 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {render ? render(PROFILE_INTRO) : PROFILE_INTRO}
          </p>
  );
}

/** « Mon parcours », also the closing link of the story's parcours chapter. */
export function ProfileParcoursLink({ className = "" }: { className?: string }) {
  return (
            <Link
              to="/parcours"
              className={`micro-button group inline-flex w-full items-center justify-center rounded-full border border-foreground bg-transparent px-6 py-3 text-foreground hover:bg-foreground hover:text-paper sm:w-auto${className ? ` ${className}` : ""}`}
            >
              Mon parcours
            </Link>
  );
}

/** « Prendre contact », also the closing link of the story's contact chapter (children: a text-free icon). */
export function ProfileContactLink({ className = "", children }: { className?: string; children?: ReactNode }) {
  return (
            <Link
              to="/contact"
              className={`group inline-flex w-full items-center justify-center px-6 py-3 text-foreground micro-interactive active:scale-95 sm:w-auto${className ? ` ${className}` : ""}`}
            >
              Prendre contact
              {children}
            </Link>
  );
}

export function ProfileActions() {
  return (
          <div className="mt-10 flex flex-col items-stretch gap-4 text-sm sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              to="/portfolio"
              className="micro-button group inline-flex w-full items-center justify-center rounded-full bg-ocean-700 px-6 py-3 font-semibold text-paper shadow-sm hover:bg-ocean-800 sm:w-auto"
              style={{ color: "var(--paper)" }}
            >
              Voir les articles parus
            </Link>
            <ProfileParcoursLink />
            <ProfileContactLink />
          </div>
  );
}

export function ProfileStats() {
  return (
          <dl className="mt-16 grid grid-cols-3 gap-8 border-t border-border pt-8 pb-8 max-sm:pt-4 max-sm:pb-4">
            {[
              { k: "5", v: "expériences dans les médias", to: "/parcours" as const, hash: "journalisme" as const },
              { k: "18", v: "podcasts réalisés et en ligne", to: "/portfolio" as const, hash: "section-radio-germaine" as const },
              { k: "1000+", v: "lignes de code sur RStudio", to: "/dataviz" as const },
            ].map((s) => (
              <div key={s.v} className="group">
                <dt className="font-serif text-3xl text-ocean">
                  <Link
                    to={s.to}
                    hash={s.hash}
                    aria-label={`${s.k} ${s.v}`}
                    className="block micro-interactive active:scale-[0.98]"
                  >
                    {s.k}
                  </Link>
                </dt>
                <dd className="mt-2 text-xs uppercase tracking-[0.18em] text-muted-foreground transition-colors group-hover:text-foreground">
                  {s.v}
                </dd>
              </div>
            ))}
          </dl>
  );
}

export function ProfilePortrait() {
  return (
            <figure className="relative">
              <div
                className="absolute -inset-x-4 -inset-y-4 rounded-3xl border border-border"
                aria-hidden
              />
              <img
                src={identiteUrl}
                srcSet={`${identiteUrl} 637w, ${identite2xUrl} 1274w`}
                sizes="(max-width: 1023px) 100vw, 637px"
                alt="Portrait de Mathys Gautier"
                loading="lazy"
                decoding="async"
                width={637}
                height={956}
                className="relative aspect-[4/5] w-full rounded-2xl object-cover object-[50%_18%] grayscale"
              />
              <figcaption className="mt-4 flex justify-between text-xs uppercase tracking-[0.2em] text-muted-foreground">
                <span>
                  Crédits : <span className="font-medium text-foreground">DR</span>
                </span>
                <span>Paris — 2025</span>
              </figcaption>
            </figure>
  );
}

/** Composition de l'accueil : le markup d'origine de « / ». */
export function HomeProfile() {
  return (
    <section id="profil" className="mx-auto max-w-6xl scroll-mt-24 px-6 pt-16 pb-8 sm:pt-24 sm:pb-24">
      <div className="grid gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:grid-rows-[auto_auto] lg:gap-20">
        <div className="order-1 flex flex-col justify-center lg:order-none lg:col-start-1 lg:row-start-1 lg:row-end-2">
          <ProfileEyebrow />
          <ProfileTitle />
          <ProfileIntro />

          <ProfileActions />

          <ProfileStats />
        </div>

        <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-end-2 lg:self-stretch">
          <div className="lg:sticky lg:top-24">
            <ProfilePortrait />
          </div>
        </div>

        <div className="order-2 lg:order-none lg:col-span-2 lg:row-start-2">
          <HomeHighlights />
        </div>
      </div>
    </section>
  );
}
