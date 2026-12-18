import { useEffect, useRef, useState } from "react";
import { subscribeScroll } from "@/components/portfolio-scroll";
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

// Une visite interne de l'accueil ne rejoue pas l'ouverture déjà affichée.
let editorialIntroDone = false;

export function HomeEditorial() {
  const { data: articles } = useSuspenseQuery(homeEditorialQueryOptions);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [introDone] = useState(() => typeof window !== "undefined" && editorialIntroDone);
  const [introReady, setIntroReady] = useState(false);
  useEffect(() => {
    editorialIntroDone = true;
    setIntroReady(true);
  }, []);
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const isVideoMedia = (article: (typeof articles)[number]) => article.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(article.image_url ?? "");
  const featured = [...articles].sort((a, b) => Number(!a.image_url || isVideoMedia(a)) - Number(!b.image_url || isVideoMedia(b))).slice(0, 4);
  const selected = featured.find((article) => article.id === selectedId);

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

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const offset = Math.max(0, Math.min(600, -section.getBoundingClientRect().top));
      section.style.setProperty("--editorial-scroll", motion.matches ? "0px" : `${offset * 0.08}px`);
    };
    const unsubscribe = subscribeScroll(update);
    motion.addEventListener("change", update);
    update();
    return () => {
      unsubscribe();
      motion.removeEventListener("change", update);
    };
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
      data-intro={introDone ? "done" : introReady ? "play" : undefined}
      className="editorial-scene relative mx-auto max-w-7xl px-6"
      onKeyDown={(event) => {
        if (event.key === "Escape" && selected) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="editorial-stage">
        <div className="editorial-intro">
          <p className="eyebrow text-ocean">Mathys Gautier · Le Parisien</p>
          <h2 id="editorial-title" className="mt-5 font-display leading-[0.95] tracking-tight">
            <span className="editorial-title-mask"><span className="editorial-title-line">Mes <span className="italic text-ocean">coups</span></span></span>
            <span className="editorial-title-mask"><span className="editorial-title-line"><span className="italic text-ocean">de cœur.</span></span></span>
          </h2>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Une sélection de reportages.<br />Cliquez sur une image pour découvrir son histoire.</p>
        </div>

        <ol className="editorial-gallery" aria-label="Reportages coups de cœur">
          {featured.map((article, index) => {
            const active = selectedId === article.id;
            const isVideo = isVideoMedia(article);
            return (
              <li key={article.id} className="editorial-artwork">
                <button
                  type="button"
                  aria-label={`Découvrir : ${article.title}`}
                  aria-expanded={active}
                  aria-controls={active ? "editorial-cartel" : undefined}
                  onClick={(event) => {
                    triggerRef.current = event.currentTarget;
                    setSelectedId(active ? null : article.id);
                  }}
                  className={`editorial-choice group w-full text-left focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ocean ${active ? "is-selected text-ocean" : "text-foreground"}`}
                >
                  <span className="editorial-image block aspect-[16/10] overflow-hidden rounded-sm bg-muted">
                    {article.image_url ? isVideo ? (
                      <span aria-hidden="true" className="flex h-full flex-col items-center justify-center gap-3 font-display text-4xl italic text-ocean">Le Parisien<span className="font-mono text-xs not-italic">Reportage vidéo ↗</span></span>
                    ) : (
                      <img data-testid="editorial-photo" src={article.image_url} alt="" width={640} height={400} loading={index > 1 ? "lazy" : "eager"} fetchPriority={index === 0 ? "high" : "auto"} decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-6xl italic text-ocean">Le Parisien</span>
                    )}
                  </span>
                  <span className="editorial-label relative mt-4 grid grid-cols-[1.75rem_minmax(0,1fr)_1.5rem] items-center gap-3 px-4 py-3">
                    <span className="editorial-label-bg glass absolute inset-0 rounded-2xl" aria-hidden="true" />
                    <span className="editorial-index relative flex h-7 w-7 items-center justify-center rounded-md border border-border font-mono text-[0.65rem] text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="editorial-choice-title relative line-clamp-3 min-w-0 font-serif text-base leading-tight sm:text-lg">{article.title}</span>
                    <ArrowUpRight className="editorial-choice-arrow relative h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="editorial-discover flex flex-col items-center gap-5 text-xs text-muted-foreground">
          <a href="#profil" className="editorial-profile no-link-underline relative inline-flex items-center gap-4 px-6 py-4 text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ocean">
            <span className="editorial-label-bg glass absolute inset-0 rounded-full" aria-hidden="true" />
            <span className="relative">Découvrir le profil</span><ArrowDown className="editorial-down relative h-4 w-4" aria-hidden="true" />
          </a>
          <Link to="/portfolio" className="no-link-underline inline-flex items-center gap-2 py-2 hover:text-ocean">Tout le portfolio <ArrowUpRight className="h-3 w-3" aria-hidden="true" /></Link>
        </div>
      </div>

      {!selected && <p className="editorial-hint glass rounded-2xl px-4 py-3 text-[0.65rem] leading-relaxed text-muted-foreground"><span className="mb-1 block font-mono uppercase tracking-[0.12em] text-ocean">La sélection</span>Cliquez sur un reportage<br />pour en découvrir les détails.</p>}

      {selected && (
        <aside
          id="editorial-cartel"
          aria-label="Article sélectionné"
          className="editorial-cartel glass fixed right-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-4 z-[45] max-h-[55svh] overflow-y-auto rounded-2xl p-5 shadow-lg min-[900px]:absolute min-[900px]:right-6 min-[900px]:bottom-8 min-[900px]:left-auto min-[900px]:z-10 min-[900px]:max-h-[min(38rem,70svh)] min-[900px]:w-80"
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
            <h3 aria-live="polite" className="mt-3 font-serif text-lg leading-tight">{selected.title}</h3>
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
            {selected.excerpt && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{selected.excerpt}</p>}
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