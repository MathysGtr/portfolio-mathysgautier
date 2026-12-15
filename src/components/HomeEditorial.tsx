import { useEffect, useRef, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { recordContentView } from "@/lib/content-views";

export const homeEditorialQueryOptions = queryOptions({
  queryKey: ["home-editorial-favorites"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("articles")
      .select("id,title,excerpt,href,date,access,coauthor,image_url,image_credit,image_alt,media_type")
      .eq("is_published", true)
      .eq("favorite", true)
      .eq("outlet", "parisien")
      .order("date", { ascending: false })
      .order("id", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
});

export function HomeEditorial() {
  const { data: articles } = useSuspenseQuery(homeEditorialQueryOptions);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const selected = articles.find((article) => article.id === selectedId);

  // A mobile inset must not follow the visitor into the original home content.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) setSelectedId(null);
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const close = () => {
    setSelectedId(null);
    triggerRef.current?.focus({ preventScroll: true });
  };

  if (articles.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="editorial-title"
      className="relative mx-auto flex min-h-[calc(100svh-5rem)] max-w-6xl flex-col px-6 pt-14 pb-10 sm:pt-20"
      onKeyDown={(event) => {
        if (event.key === "Escape" && selected) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="mb-10 flex items-center gap-4 text-ocean">
        <span className="h-px w-10 bg-ocean/50" aria-hidden="true" />
        <p className="eyebrow">Mathys Gautier · Sélection éditoriale</p>
      </div>
      <h2 id="editorial-title" className="font-display text-5xl leading-none tracking-tight sm:text-7xl">
        Mes <span className="italic text-ocean">coups de cœur.</span>
      </h2>
      <p className="mt-5 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Le Parisien <span className="mx-2 text-ocean" aria-hidden="true">/</span> Cliquez pour découvrir un article
      </p>

      <ol className="mt-10 mb-12 w-full md:w-[64%]">
        {articles.map((article, index) => {
          const active = selectedId === article.id;
          return (
            <li key={article.id} className="border-b border-border first:border-t">
              <button
                type="button"
                aria-label={`Découvrir : ${article.title}`}
                aria-expanded={active}
                aria-controls={active ? "editorial-cartel" : undefined}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedId(active ? null : article.id);
                }}
                className={`editorial-choice group grid w-full grid-cols-[2.5rem_minmax(0,1fr)_1rem] items-center gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ocean ${active ? "text-ocean" : "text-foreground"}`}
              >
                <span className={`editorial-index flex h-8 w-10 items-center justify-center rounded-full border font-mono text-xs ${active ? "border-ocean bg-ocean text-primary-foreground" : "border-border text-muted-foreground"}`}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="editorial-choice-title min-w-0 font-serif text-xl leading-tight sm:text-2xl">
                  {article.title}
                </span>
                <ArrowUpRight className={`editorial-choice-arrow h-4 w-4 ${active ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-auto flex flex-wrap items-center gap-x-8 gap-y-4 text-xs text-muted-foreground">
        <a href="#profil" className="no-link-underline inline-flex items-center gap-3 rounded-sm py-2 hover:text-ocean focus-visible:outline-2 focus-visible:outline-ocean">
          Découvrir le profil <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
        <Link to="/portfolio" className="no-link-underline inline-flex items-center gap-2 py-2 hover:text-ocean">
          Tout le portfolio <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      {selected && (
        <aside
          id="editorial-cartel"
          aria-label="Article sélectionné"
          className="editorial-cartel fixed right-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-4 z-[45] max-h-[60svh] overflow-y-auto rounded-2xl border border-border bg-background p-5 shadow-lg md:absolute md:right-6 md:bottom-24 md:left-auto md:z-10 md:max-h-none md:w-[30%] md:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ocean">Le Parisien · Coup de cœur</p>
            <button type="button" aria-label="Fermer l’encart" onClick={close} className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ocean">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div key={selected.id}>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
              {selected.date && <time dateTime={selected.date}>{new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(selected.date))}</time>}
              {selected.access && <span className="rounded-full border border-border px-2 py-0.5">{selected.access}</span>}
            </div>
            <h3 aria-live="polite" className="mt-4 font-serif text-xl leading-tight">{selected.title}</h3>
            {selected.image_url && (
              <figure className="mt-4">
                <div className="aspect-[16/9] overflow-hidden rounded-lg border border-border bg-muted">
                  {selected.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(selected.image_url) ? (
                    <video src={selected.image_url} controls playsInline preload="none" aria-label={selected.image_alt || selected.title} className="h-full w-full object-contain">
                      <track kind="captions" srcLang="fr" label="Sans dialogue" src="data:text/vtt,WEBVTT" />
                    </video>
                  ) : (
                    <img src={selected.image_url} alt={selected.image_alt || selected.title} width={480} height={270} decoding="async" className="h-full w-full object-cover" />
                  )}
                </div>
                {selected.image_credit && <figcaption className="mt-2 text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">Crédits : {selected.image_credit}</figcaption>}
              </figure>
            )}
            {selected.excerpt && <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{selected.excerpt}</p>}
            {selected.coauthor && <p className="mt-3 text-xs italic text-muted-foreground">Écrit avec {selected.coauthor}</p>}
            {selected.href && (
              <a href={selected.href} target="_blank" rel="noopener noreferrer" onClick={() => recordContentView("article", selected.id)} onAuxClick={(event) => { if (event.button === 1) recordContentView("article", selected.id); }} className="no-link-underline mt-5 inline-flex items-center gap-3 border-b border-ocean/40 pb-1 text-xs font-semibold text-ocean hover:border-ocean">
                Lire l’article <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}