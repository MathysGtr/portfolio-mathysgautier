import type { ReactNode } from "react";

/* Parties de la page Contact, partagées avec /recit. */

/** children : compléments de la ligne « Mail : » (bouton de copie sur /contact). */
export function ContactIntro({
  as: Title = "h1",
  wrap,
  children,
}: {
  as?: "h1" | "h2";
  /** Lets /recit animate the title words; the text itself is only written here. */
  wrap?: (children: ReactNode) => ReactNode;
  children?: ReactNode;
}) {
  const title = (
            <>
            Une piste, <em className="not-italic text-ocean">une idée,</em> un projet&nbsp;?
            </>
  );
  return (
    <>
          <p className="eyebrow text-ocean mb-12">Contact</p>
          <Title className="mt-12 font-display text-5xl leading-[1.05] sm:text-6xl">
            {wrap ? wrap(title) : title}
          </Title>
          <p className="mt-16 max-w-md text-base leading-relaxed text-muted-foreground">
            J’accueille avec beaucoup de plaisir les propositions de collaboration, de reportage ou même les questions !
            <br />
            Je réponds en général sous 1 à 3 jours.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Mail :</span>
            <a href="mailto:mathys.gautier@sciencespo.fr" className="break-all text-sm text-ocean underline underline-offset-4">
              mathys.gautier@sciencespo.fr
            </a>
            {children}
          </div>
    </>
  );
}

export function ContactTopics({
  renderTopic = (children) => children,
}: {
  renderTopic?: (children: ReactNode, index: number) => ReactNode;
}) {
  return (
    <>
            <h2 className="font-serif text-lg text-foreground">Pour quels sujets m’écrire&nbsp;?</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>{renderTopic(<>Idées de reportages ou de sujets d’enquête à creuser ensemble.</>, 0)}</li>
              <li>{renderTopic(<>Propositions de pige pour une rédaction.</>, 1)}</li>
              <li>{renderTopic(<>Collaborations data : nettoyage, analyse et mise en forme de jeux de données.</>, 2)}</li>
              <li>{renderTopic(<>Interviews, interventions et questions sur mes différents travaux publiés.</>, 3)}</li>
            </ul>
    </>
  );
}
