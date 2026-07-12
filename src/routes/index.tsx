import { createFileRoute, Link } from "@tanstack/react-router";
import identiteAsset from "@/assets/identite-5.jpg.asset.json";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24 sm:pt-24">
      <div className="grid gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div className="flex flex-col justify-center">
          <p className="eyebrow uppercase">Datajournaliste en devenir</p>
          <h1 className="mt-6 font-serif text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Fouiller et croiser <br />
            <span className="italic text-muted-foreground">les données,</span>
            <br />
            pour décrypter le réel.
          </h1>
          <p className="mt-8 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Actuellement en master à l’École de Journalisme de Sciences Po Paris,
            doublement diplômé en sciences sociales (Sciences Po) et en
            mathématiques (Université Paris Cité), je me spécialise progressivement
            dans le datajournalisme en me formant à l’investigation, l’OSINT et
            l’analyse de données.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-6 text-sm">
            <Link
              to="/portfolio"
              className="group inline-flex items-center gap-3 border border-foreground bg-foreground px-6 py-3 text-background transition-colors hover:bg-background hover:text-foreground"
            >
              Voir les articles
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link to="/contact" className="border-b border-foreground pb-1">
              Prendre contact
            </Link>
          </div>

          <dl className="mt-16 grid grid-cols-3 gap-8 border-t border-border pt-8">
            {[
              { k: "5", v: "expériences dans les médias" },
              { k: "18", v: "podcasts réalisés" },
              { k: "1000+", v: "lignes de code sur RStudio" },
            ].map((s) => (
              <div key={s.v}>
                <dt className="font-serif text-3xl">{s.k}</dt>
                <dd className="mt-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  {s.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="relative">
          <div className="absolute -inset-x-4 -inset-y-4 border border-border" aria-hidden />
          <img
            src={identiteAsset.url}
            alt="Portrait de Mathys Gautier"
            width={1024}
            height={1280}
            className="relative aspect-[4/5] w-full object-cover object-[center_40%] grayscale"
          />
          <figcaption className="mt-4 flex justify-between text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <span></span>
            <span>Paris — 2025</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
