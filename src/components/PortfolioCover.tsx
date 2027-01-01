import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

/* Couverture du portfolio, partagée avec /recit. */

/** `wrap` lets /recit animate the title words; the text itself is only written here. */
export function PortfolioIntro({
  as: Title = "h1",
  wrap,
}: {
  as?: "h1" | "h2";
  wrap?: (children: ReactNode) => ReactNode;
}) {
  const title = (
              <>
              Mes <em className="not-italic text-ocean">réalisations</em>
              </>
  );
  return (
          <div>
            <p className="text-[0.65rem] uppercase tracking-[0.28em] text-ocean">Portfolio</p>
            <Title className="font-display text-5xl leading-[1.02] sm:text-6xl" style={{ marginTop: "3rem" }}>
              {wrap ? wrap(title) : title}
            </Title>
            <p className="mt-16 max-w-lg text-base leading-relaxed text-muted-foreground">
              Des podcasts au datajournalisme… quelques réalisations&nbsp;!
            </p>
          </div>
  );
}

/** basePath : vide sur /portfolio, « /portfolio » ailleurs pour que les ancres #section-… fonctionnent. */
export function PortfolioWelcomed({ basePath = "" }: { basePath?: string }) {
  return (
          <div className="mt-8 flex flex-col justify-center lg:col-span-2 lg:mt-0">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">Ils m’ont accueilli</p>
            <ul className="mt-6 flex flex-col gap-y-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-3">
              {[
                { alt: "Le Parisien", href: "#section-parisien" },
                { alt: "Sciences Po TV", href: "#section-sciences-po-tv" },
                { alt: "Citoyens.com", href: "#section-citoyens" },
                { alt: "Radio Germaine", href: "#section-radio-germaine" },
                { alt: "France Télévisions", href: "/parcours#journalisme" },
              ].map((l, i, arr) => (
                <li key={l.alt} className="flex items-center gap-x-4">
                  <span aria-hidden className="inline text-ocean-500 sm:hidden">
                    •
                  </span>
                  {l.href.startsWith("/") ? (
                    <Link
                      to="/parcours"
                      hash="journalisme"
                      aria-label={`Aller à la section ${l.alt}`}
                      className="micro-interactive active:scale-[0.98] group inline-flex items-baseline font-serif text-lg leading-none transition hover:text-ocean sm:text-xl"
                    >
                      {l.alt}
                    </Link>
                  ) : (
                    <a
                      href={`${basePath}${l.href}`}
                      aria-label={`Aller à la section ${l.alt}`}
                      className="micro-interactive active:scale-[0.98] group inline-flex items-baseline font-serif text-lg leading-none transition hover:text-ocean sm:text-xl"
                    >
                      {l.alt}
                    </a>
                  )}
                  {i < arr.length - 1 && (
                    <span aria-hidden className="hidden text-muted-foreground/60 sm:inline">
                      —
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
  );
}
