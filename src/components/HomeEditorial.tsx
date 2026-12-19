import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUpRight, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { recordContentView } from "@/lib/content-views";
import { PortfolioLink } from "@/components/PortfolioLink";
import { ARTICLE_IMAGE_SIZES } from "@/components/ArticleCard";

export const homeEditorialQueryOptions = queryOptions({
  queryKey: ["home-editorial-favorites"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("articles")
      .select("id,title,excerpt,href,date,access,coauthor,image_url,image_credit,image_alt,media_type,image_width,image_height")
      .eq("is_published", true)
      .eq("favorite", true)
      .eq("outlet", "parisien")
      .order("date", { ascending: false })
      .order("id", { ascending: true });
    if (error) throw error;
    // Couvertures des autres articles publiés : elles composent la vague d'ouverture.
    const { data: covers, error: coversError } = await supabase
      .from("articles")
      .select("id,image_url,media_type")
      .eq("is_published", true)
      .not("image_url", "is", null)
      .order("date", { ascending: false })
      .order("id", { ascending: true })
      .limit(30);
    if (coversError) throw coversError;
    return { articles: data ?? [], covers: covers ?? [] };
  },
});

// Une visite interne de l'accueil ne rejoue pas l'ouverture déjà affichée.
let editorialIntroDone = false;

const OPENING_MS = 5400;
const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";
const EASE_OUT = "cubic-bezier(.22,1,.36,1)";

/**
 * Ouverture façon Getty : le nom au centre, puis une vague de couvertures qui grandit
 * entre les mots du titre, se disperse, et dont les visuels retenus rejoignent leur place.
 */
function playOpening(stage: HTMLElement, opening: HTMLElement, onEnd: () => void) {
  const rect = stage.getBoundingClientRect();
  // Le bandeau cookies de la première visite ne doit pas recouvrir l'ouverture.
  const banner = document
    .querySelector('[role="dialog"][aria-label="Préférences de cookies"]')
    ?.getBoundingClientRect();
  const floor = banner && banner.top > rect.top + 200 ? banner.top : window.innerHeight;
  const height = Math.max(220, Math.min(rect.height, floor - Math.max(rect.top, 0)));
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + height / 2;
  const waveWidth = Math.min(rect.width * 0.38, 440);
  const thumb = waveWidth * 0.22;
  const amplitude = waveWidth * 0.2;
  const wordGap = waveWidth / 2 + thumb / 2 + 14;
  opening.style.height = `${height}px`;
  opening.style.setProperty("--tw", `${thumb}px`);

  const ghosts = Array.from(opening.querySelectorAll<HTMLElement>(".editorial-opening-thumb"));
  const cards = Array.from(stage.querySelectorAll<HTMLElement>(".editorial-gallery .editorial-image"));
  const total = ghosts.length + cards.length;
  const cardSlots = cards.map((_, k) =>
    cards.length > 1 ? Math.round((k * (total - 1)) / (cards.length - 1)) : Math.floor(total / 2),
  );
  const freeSlots = Array.from({ length: total }, (_, slot) => slot).filter((slot) => !cardSlots.includes(slot));
  const spread = Math.min(rect.width * 0.36, height * 0.34);
  const at = (ms: number) => ms / OPENING_MS;
  const [growStart, growEnd, hold, scatter] = [at(1200), at(2800), at(3300), at(4100)];
  const options = { duration: OPENING_MS, easing: "linear" } as const;
  const animations: Animation[] = [];

  const path = (slot: number) => {
    const u = total > 1 ? slot / (total - 1) : 0.5;
    const angle = slot * 2.399963;
    const radius = spread * Math.sqrt((slot + 0.5) / total);
    return {
      x: (u - 0.5) * waveWidth,
      y: -Math.sin(u * Math.PI * 2) * amplitude,
      sx: Math.cos(angle) * radius,
      sy: Math.sin(angle) * radius * 0.8,
    };
  };
  const frames = (place: (x: number, y: number, scale: number) => string, slot: number, last: Keyframe): Keyframe[] => {
    const { x, y, sx, sy } = path(slot);
    const wave = (g: number) => place(x * g, y * g, g);
    return [
      { offset: 0, opacity: 0, transform: wave(0.1) },
      { offset: growStart, opacity: 0, transform: wave(0.1), easing: EASE_IN_OUT },
      { offset: growStart + at(350), opacity: 1 },
      { offset: growEnd, opacity: 1, transform: wave(1), easing: "linear" },
      { offset: hold, opacity: 1, transform: wave(1.06), easing: EASE_IN_OUT },
      { offset: scatter, opacity: 1, transform: place(sx, sy, 1.5), easing: EASE_OUT },
      { offset: 1, ...last },
    ];
  };

  ghosts.forEach((ghost, k) => {
    const slot = freeSlots[k] ?? k;
    const { sx, sy } = path(slot);
    const place = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) scale(${scale})`;
    ghost.style.zIndex = String(slot);
    animations.push(
      ghost.animate(frames(place, slot, { opacity: 0, transform: place(sx * 1.9, sy * 1.9, 1.1) }), {
        ...options,
        fill: "both",
      }),
    );
  });
  cards.forEach((card, k) => {
    const box = card.getBoundingClientRect();
    if (!box.width) return;
    const ratio = thumb / box.width;
    const dx = centerX - (box.left + box.width / 2);
    const dy = centerY - (box.top + box.height / 2);
    const place = (x: number, y: number, scale: number) =>
      `translate(${dx + x}px, ${dy + y}px) scale(${scale * ratio})`;
    animations.push(
      card.animate(frames(place, cardSlots[k] ?? k, { opacity: 1, transform: "translate(0px, 0px) scale(1)" }), {
        ...options,
        fill: "backwards",
      }),
    );
  });

  const name = opening.querySelector<HTMLElement>(".editorial-opening-name");
  if (name) {
    const lift = `translateY(${-(height / 2 - 28)}px)`;
    animations.push(
      name.animate(
        [
          { offset: 0, opacity: 0, transform: "translateY(0px)" },
          { offset: at(400), opacity: 1 },
          { offset: at(800), opacity: 1, transform: "translateY(0px)", easing: EASE_IN_OUT },
          { offset: at(1300), opacity: 1 },
          { offset: at(1700), opacity: 0, transform: lift },
          { offset: 1, opacity: 0, transform: lift },
        ],
        { ...options, fill: "both" },
      ),
    );
  }
  opening.querySelectorAll<HTMLElement>(".editorial-opening-word").forEach((word) => {
    const side = word.dataset["side"] === "left" ? -1 : 1;
    const move = (g: number) => `translate(${side * wordGap * g}px, -50%)`;
    animations.push(
      word.animate(
        [
          { offset: 0, opacity: 0, transform: move(0.1) },
          { offset: growStart, opacity: 0, transform: move(0.1), easing: EASE_IN_OUT },
          { offset: growStart + at(500), opacity: 1 },
          { offset: growEnd, opacity: 1, transform: move(1), easing: "linear" },
          { offset: hold, opacity: 1, transform: move(1.06) },
          { offset: hold + at(400), opacity: 0 },
          { offset: 1, opacity: 0, transform: move(1.06) },
        ],
        { ...options, fill: "both" },
      ),
    );
  });
  (stage.parentElement ?? stage)
    .querySelectorAll<HTMLElement>(".editorial-intro, .editorial-label, .editorial-discover, .editorial-hint")
    .forEach((element) => {
      animations.push(
        element.animate(
          [
            { offset: 0, opacity: 0, translate: "0 1rem" },
            { offset: scatter + at(200), opacity: 0, translate: "0 1rem", easing: EASE_OUT },
            { offset: 1, opacity: 1, translate: "0 0" },
          ],
          { ...options, fill: "backwards" },
        ),
      );
    });

  let cancelled = false;
  const timer = window.setTimeout(() => {
    if (!cancelled) onEnd();
  }, OPENING_MS);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    animations.forEach((animation) => animation.cancel());
  };
}

/** titleAs : « p » sur /recit, où le seul h1 de la page doit précéder les h2. */
export function HomeEditorial({ titleAs: Title = "h2" }: { titleAs?: "h2" | "p" } = {}) {
  const {
    data: { articles, covers },
  } = useSuspenseQuery(homeEditorialQueryOptions);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [intro, setIntro] = useState<"done" | "play" | "ready" | undefined>(() =>
    typeof window !== "undefined" && editorialIntroDone ? "done" : undefined,
  );
  const sectionRef = useRef<HTMLElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editorialIntroDone) return;
    editorialIntroDone = true;
    setIntro(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "ready" : "play");
  }, []);
  useLayoutEffect(() => {
    if (intro !== "play") return;
    const stage = sectionRef.current?.querySelector<HTMLElement>(".editorial-stage");
    if (!stage || !openingRef.current) return;
    return playOpening(stage, openingRef.current, () => setIntro("ready"));
  }, [intro]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const isVideoMedia = (article: (typeof articles)[number]) =>
    article.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(article.image_url ?? "");
  const isVideoUrl = (cover: { image_url: string | null; media_type: string | null }) =>
    cover.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(cover.image_url ?? "");
  const featured = [...articles]
    .sort((a, b) => Number(!a.image_url || isVideoMedia(a)) - Number(!b.image_url || isVideoMedia(b)))
    .slice(0, 4);
  const selected = featured.find((article) => article.id === selectedId);
  const waveCovers = covers
    .filter((cover) => cover.image_url && !isVideoUrl(cover) && !featured.some((article) => article.id === cover.id))
    .slice(0, 14);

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
      data-intro={intro}
      className="editorial-scene relative mx-auto max-w-7xl px-6"
      onKeyDown={(event) => {
        if (event.key === "Escape" && selected) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="editorial-stage">
        {intro === "play" && (
          <div ref={openingRef} className="editorial-opening" aria-hidden="true">
            <p className="editorial-opening-name">Mathys Gautier</p>
            <p className="editorial-opening-word" data-side="left">
              Mes <span className="italic text-ocean">coups</span>
            </p>
            <p className="editorial-opening-word" data-side="right">
              <span className="italic text-ocean">de cœur.</span>
            </p>
            {waveCovers.map((cover) => (
              <span key={cover.id} className="editorial-opening-thumb">
                <img src={cover.image_url ?? undefined} alt="" width={160} height={100} decoding="async" />
              </span>
            ))}
          </div>
        )}
        <div className="editorial-intro">
          <p className="eyebrow text-ocean">Mathys Gautier</p>
          <Title id="editorial-title" className="editorial-title mt-5 font-display leading-[0.95] tracking-tight">
            <span className="editorial-title-mask">
              <span className="editorial-title-line">
                Quelques <span className="italic text-ocean">articles</span>
              </span>
            </span>
            <span className="editorial-title-mask">
              <span className="editorial-title-line">
                <span className="italic text-ocean">data.</span>
              </span>
            </span>
          </Title>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Une sélection de reportages que j'ai réalisés.
            <br />
            Cliquez sur l'une des vignettes pour le découvrir.
          </p>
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
                  <span
                    className={`editorial-image mx-auto block overflow-hidden rounded-sm bg-muted ${
                      article.image_url && !isVideo ? "w-fit max-w-full" : "aspect-[16/10]"
                    }`}
                  >
                    {article.image_url ? (
                      isVideo ? (
                        <span
                          aria-hidden="true"
                          className="flex h-full flex-col items-center justify-center gap-3 font-display text-4xl italic text-ocean"
                        >
                          Le Parisien<span className="font-mono text-xs not-italic">Reportage vidéo ↗</span>
                        </span>
                      ) : (
                        <img
                          data-testid="editorial-photo"
                          src={article.image_url}
                          alt=""
                          width={article.image_width ?? undefined}
                          height={article.image_height ?? undefined}
                          sizes={ARTICLE_IMAGE_SIZES}
                          loading="eager"
                          fetchPriority={index === 0 ? "high" : "auto"}
                          decoding="async"
                          className="block h-auto w-auto max-w-full"
                        />
                      )
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-full items-center justify-center font-display text-6xl italic text-ocean"
                      >
                        Le Parisien
                      </span>
                    )}
                  </span>
                  <span className="editorial-label relative mt-4 grid grid-cols-[1.75rem_minmax(0,1fr)_1.5rem] items-center gap-3 px-4 py-3">
                    <span className="editorial-label-bg glass absolute inset-0 rounded-2xl" aria-hidden="true" />
                    <span className="editorial-index relative flex h-7 w-7 items-center justify-center rounded-md border border-border font-mono text-[0.65rem] text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="editorial-choice-title relative line-clamp-3 min-w-0 font-serif text-base leading-tight sm:text-lg">
                      {article.title}
                    </span>
                    <ArrowUpRight className="editorial-choice-arrow relative h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="editorial-discover flex flex-col items-center gap-5 text-xs text-muted-foreground">
          <a
            href="#profil"
            className="editorial-profile no-link-underline relative inline-flex items-center gap-4 px-6 py-4 text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ocean"
          >
            <span className="editorial-label-bg glass absolute inset-0 rounded-full" aria-hidden="true" />
            <span className="relative">Découvrir le profil</span>
            <ArrowDown className="editorial-down relative h-4 w-4" aria-hidden="true" />
          </a>
          <PortfolioLink />
        </div>
      </div>

      {!selected && (
        <p className="editorial-hint glass rounded-2xl px-4 py-3 text-[0.65rem] leading-relaxed text-muted-foreground">
          <span className="mb-1 block font-mono uppercase tracking-[0.12em] text-ocean">La sélection</span>Cliquez sur
          un reportage
          <br />
          pour en découvrir les détails.
        </p>
      )}

      {selected && (
        <aside
          id="editorial-cartel"
          aria-label="Article sélectionné"
          className="editorial-cartel glass fixed right-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-4 z-[45] max-h-[55svh] overflow-y-auto rounded-2xl p-5 shadow-lg min-[900px]:absolute min-[900px]:right-6 min-[900px]:bottom-8 min-[900px]:left-auto min-[900px]:z-10 min-[900px]:max-h-[min(38rem,70svh)] min-[900px]:w-80"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ocean">
              Le Parisien · Coup de cœur
            </p>
            <button
              type="button"
              aria-label="Fermer l’encart"
              onClick={close}
              className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ocean"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div key={selected.id}>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
              {selected.date && (
                <time dateTime={selected.date}>
                  {new Intl.DateTimeFormat("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(selected.date))}
                </time>
              )}
              {selected.access && (
                <span className="rounded-full border border-border px-2 py-0.5">{selected.access}</span>
              )}
            </div>
            <h3 aria-live="polite" className="mt-3 font-serif text-lg leading-tight">
              {selected.title}
            </h3>
            {selected.image_url && (
              <figure className="mt-4">
                <div className="mx-auto w-fit max-w-full overflow-hidden rounded-lg border border-border bg-muted">
                  {selected.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(selected.image_url) ? (
                    <video
                      src={selected.image_url}
                      controls
                      playsInline
                      preload="none"
                      aria-label={selected.image_alt || selected.title}
                      width={selected.image_width ?? undefined}
                      height={selected.image_height ?? undefined}
                      style={{
                        aspectRatio:
                          selected.image_width && selected.image_height
                            ? `${selected.image_width} / ${selected.image_height}`
                            : "16 / 9",
                      }}
                      className="block h-auto max-h-[45svh] w-full"
                    >
                      <track kind="captions" srcLang="fr" label="Sans dialogue" src="data:text/vtt,WEBVTT" />
                    </video>
                  ) : (
                    <img
                      src={selected.image_url}
                      alt={selected.image_alt || selected.title}
                      width={selected.image_width ?? undefined}
                      height={selected.image_height ?? undefined}
                      sizes={ARTICLE_IMAGE_SIZES}
                      decoding="async"
                      className="block h-auto max-h-[45svh] w-auto max-w-full"
                    />
                  )}
                </div>
                {selected.image_credit && (
                  <figcaption className="mt-2 text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">
                    Crédits : {selected.image_credit}
                  </figcaption>
                )}
              </figure>
            )}
            {selected.excerpt && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{selected.excerpt}</p>
            )}
            {selected.coauthor && (
              <p className="mt-3 text-xs italic text-muted-foreground">Écrit avec {selected.coauthor}</p>
            )}
            {selected.href && (
              <a
                href={selected.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordContentView("article", selected.id)}
                onAuxClick={(event) => {
                  if (event.button === 1) recordContentView("article", selected.id);
                }}
                className="no-link-underline mt-5 inline-flex items-center gap-3 border-b border-ocean/40 pb-1 text-xs font-semibold text-ocean hover:border-ocean"
              >
                Lire l’article <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}
