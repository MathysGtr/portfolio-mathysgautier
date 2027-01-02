import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { subscribeScroll } from "@/components/portfolio-scroll";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUpRight, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { recordContentView } from "@/lib/content-views";
import { PortfolioLink } from "@/components/PortfolioLink";
import { ARTICLE_IMAGE_SIZES } from "@/components/ArticleCard";
import { EDITORIAL_TITLE } from "@/lib/home-meta";

/** Nombre d'articles de la sélection (modifiable jusqu'à 8). */
export const EDITORIAL_COUNT = 6;

const ARTICLE_FIELDS =
  "id,title,excerpt,href,date,access,coauthor,image_url,image_credit,image_alt,media_type,image_width,image_height";

export const homeEditorialQueryOptions = queryOptions({
  queryKey: ["home-editorial-favorites"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("articles")
      .select(ARTICLE_FIELDS)
      .eq("is_published", true)
      .eq("favorite", true)
      .eq("outlet", "parisien")
      .order("date", { ascending: false })
      .order("id", { ascending: true });
    if (error) throw error;
    const articles = data ?? [];
    // Sélection incomplète : les articles publiés les plus récents ayant une image la complètent.
    let recent: typeof articles = [];
    if (articles.length < EDITORIAL_COUNT) {
      const { data: more, error: moreError } = await supabase
        .from("articles")
        .select(ARTICLE_FIELDS)
        .eq("is_published", true)
        .not("image_url", "is", null)
        .order("date", { ascending: false })
        .order("id", { ascending: true })
        .limit(EDITORIAL_COUNT * 2 + articles.length);
      if (moreError) throw moreError;
      recent = more ?? [];
    }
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
    return { articles, recent, covers: covers ?? [] };
  },
});

// Une visite interne de l'accueil ne rejoue pas l'ouverture déjà affichée.
let editorialIntroDone = false;
const INTRO_SESSION_KEY = "mg-editorial-intro-done";

const OPENING_MS = 2000;
/** Le nom reste seul à l'écran pendant ce temps, comme dans la page reçue du serveur. */
const NAME_MS = 700;
export const WAVE_COVERS = { desktop: 8, portrait: 6 } as const;
const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";
const EASE_OUT = "cubic-bezier(.22,1,.36,1)";

function shouldUseLightOpening(): boolean {
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  return connection?.saveData === true || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "");
}

/**
 * Ouverture façon Getty, en plein écran : le nom seul au centre (l'état rendu par le serveur),
 * puis il s'efface pendant qu'une vague de couvertures se déploie, se disperse, et que les
 * visuels retenus rejoignent leur place. Sur téléphone, la vague est verticale.
 */
function playOpening(stage: HTMLElement, opening: HTMLElement, onEnd: () => void, light = false) {
  const portrait = window.matchMedia("(max-width: 899px)").matches;
  const duration = OPENING_MS;
  const viewWidth = opening.clientWidth;
  const height = opening.clientHeight;
  const centerX = viewWidth / 2;
  const centerY = height / 2;
  const nameEnd = NAME_MS / duration;
  /** Position dans le temps restant une fois le nom affiché seul. */
  const at = (share: number) => nameEnd + share * (1 - nameEnd);
  const options = { duration, easing: "linear" } as const;
  const animations: Animation[] = [];
  const name = opening.querySelector<HTMLElement>(".editorial-opening-name");
  const backdrop = opening.querySelector<HTMLElement>(".editorial-opening-bg");
  const pageParts = (stage.parentElement ?? stage).querySelectorAll<HTMLElement>(
    ".editorial-intro, .editorial-label, .editorial-discover",
  );
  // Le nom part de l'état déjà affiché : visible, centré, sans fondu d'entrée.
  name &&
    animations.push(
      name.animate(
        [
          { offset: 0, opacity: 1, transform: "translateY(0px)" },
          { offset: nameEnd, opacity: 1, transform: "translateY(0px)", easing: EASE_IN_OUT },
          { offset: at(light ? 0.4 : 0.13), opacity: 0, transform: "translateY(-12px)" },
          { offset: 1, opacity: 0, transform: "translateY(-12px)" },
        ],
        { ...options, fill: "both" },
      ),
    );
  const finish = () => {
    let ended = false;
    const removeListeners = () => {
      window.removeEventListener("click", end, true);
      window.removeEventListener("wheel", end);
      window.removeEventListener("touchmove", end);
      window.removeEventListener("scroll", end);
      motion.removeEventListener("change", end);
    };
    const end = () => {
      if (ended) return;
      ended = true;
      window.clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
      removeListeners();
      onEnd();
    };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setTimeout(end, duration);
    window.addEventListener("click", end, { capture: true, passive: true });
    window.addEventListener("wheel", end, { passive: true });
    window.addEventListener("touchmove", end, { passive: true });
    window.addEventListener("scroll", end, { passive: true });
    motion.addEventListener("change", end);
    return () => {
      ended = true;
      window.clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
      removeListeners();
    };
  };
  // Le titre, les libellés et les boutons n'apparaissent qu'à la fin, sans aucun déplacement.
  const revealPage = (from: number) =>
    pageParts.forEach((element) => {
      animations.push(
        element.animate(
          [
            { offset: 0, opacity: 0 },
            { offset: from, opacity: 0, easing: EASE_OUT },
            { offset: 1, opacity: 1 },
          ],
          { ...options, fill: "backwards" },
        ),
      );
    });
  const fadeBackdrop = (from: number, to: number) =>
    backdrop &&
    animations.push(
      backdrop.animate(
        [
          { offset: 0, opacity: 1 },
          { offset: from, opacity: 1 },
          { offset: to, opacity: 0 },
          { offset: 1, opacity: 0 },
        ],
        { ...options, fill: "both" },
      ),
    );

  if (light) {
    // Connexion économe ou lente : le nom, puis la simple apparition des cartes.
    stage.querySelectorAll<HTMLElement>(".editorial-gallery .editorial-image").forEach((card, index) => {
      const start = Math.min(at(0.5), at(0.1) + index * 0.04);
      animations.push(
        card.animate(
          [
            { offset: 0, opacity: 0, transform: "translateY(12px)" },
            { offset: start, opacity: 0, transform: "translateY(12px)", easing: EASE_OUT },
            { offset: 1, opacity: 1, transform: "translateY(0px)" },
          ],
          { ...options, fill: "backwards" },
        ),
      );
    });
    fadeBackdrop(nameEnd, at(0.45));
    revealPage(at(0.5));
    return finish();
  }

  // Paysage : vague horizontale. Portrait : vague verticale de miniatures 4/5.
  let waveLength: number, thumbWidth: number, thumbHeight: number, amplitude: number;
  let spreadX: number, spreadY: number;
  if (portrait) {
    thumbWidth = viewWidth * 0.24;
    thumbHeight = thumbWidth * 1.25;
    waveLength = Math.min(height * 0.46, height - thumbHeight - 160);
    amplitude = Math.min(viewWidth * 0.18, viewWidth / 2 - thumbWidth / 2 - 8);
    spreadY = height * 0.36;
    spreadX = Math.min(viewWidth * 0.26, spreadY * 0.6);
  } else {
    const width = Math.min(viewWidth, 1232);
    waveLength = Math.min(width * 0.38, 440);
    thumbWidth = waveLength * 0.22;
    thumbHeight = thumbWidth * 0.625;
    amplitude = waveLength * 0.2;
    spreadX = Math.min(width * 0.36, height * 0.34);
    spreadY = spreadX * 0.8;
  }
  opening.style.setProperty("--tw", `${thumbWidth}px`);
  opening.style.setProperty("--th", `${thumbHeight}px`);

  const ghosts = Array.from(opening.querySelectorAll<HTMLElement>(".editorial-opening-thumb"));
  // Positions réelles des cartes ; en portrait, seules celles du premier écran rejoignent la vague.
  const cards = Array.from(stage.querySelectorAll<HTMLElement>(".editorial-gallery .editorial-image"))
    .map((card) => ({ card, box: card.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && (!portrait || (box.top < height - 40 && box.bottom > 0)));
  const total = ghosts.length + cards.length;
  const cardSlots = cards.map((_, k) =>
    cards.length > 1 ? Math.round((k * (total - 1)) / (cards.length - 1)) : Math.floor(total / 2),
  );
  const freeSlots = Array.from({ length: total }, (_, slot) => slot).filter((slot) => !cardSlots.includes(slot));
  const [growEnd, hold, scatter] = [at(0.37), at(0.47), at(0.66)];

  const path = (slot: number) => {
    const u = total > 1 ? slot / (total - 1) : 0.5;
    const angle = slot * 2.399963;
    const reach = Math.sqrt((slot + 0.5) / total);
    const along = (u - 0.5) * waveLength;
    const across = Math.sin(u * Math.PI * 2) * amplitude;
    return {
      x: portrait ? across : along,
      y: portrait ? along : -across,
      sx: Math.cos(angle) * spreadX * reach,
      sy: Math.sin(angle) * spreadY * reach,
    };
  };
  const frames = (
    place: (x: number, y: number, scale: number) => string,
    slot: number,
    last: Keyframe,
    clip?: string,
  ): Keyframe[] => {
    const { x, y, sx, sy } = path(slot);
    const wave = (g: number) => place(x * g, y * g, g);
    const clipped = clip ? { clipPath: clip } : {};
    return [
      { offset: 0, opacity: 0, transform: wave(0.1), ...clipped },
      { offset: nameEnd, opacity: 0, transform: wave(0.1), easing: EASE_IN_OUT, ...clipped },
      { offset: at(0.09), opacity: 1 },
      { offset: growEnd, opacity: 1, transform: wave(1), easing: "linear", ...clipped },
      { offset: hold, opacity: 1, transform: wave(1.06), easing: EASE_IN_OUT, ...clipped },
      {
        offset: scatter,
        opacity: 1,
        transform: place(sx, sy, portrait ? 1.25 : 1.5),
        easing: EASE_OUT,
        ...clipped,
      },
      { offset: 1, ...last, ...(clip ? { clipPath: "inset(0px 0px)" } : {}) },
    ];
  };

  ghosts.forEach((ghost, k) => {
    const slot = freeSlots[k] ?? k;
    const { sx, sy } = path(slot);
    const place = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) scale(${scale})`;
    const away = portrait ? 1.35 : 1.9;
    ghost.style.zIndex = String(slot);
    animations.push(
      ghost.animate(frames(place, slot, { opacity: 0, transform: place(sx * away, sy * away, 1.1) }), {
        ...options,
        fill: "both",
      }),
    );
  });
  cards.forEach(({ card, box }, k) => {
    let ratio = thumbWidth / box.width;
    let clip: string | undefined;
    if (portrait) {
      // La carte prend le format 4/5 de la vague, puis se découvre en rejoignant sa place.
      const wide = box.width / box.height > thumbWidth / thumbHeight;
      ratio = wide ? thumbHeight / box.height : thumbWidth / box.width;
      const insetX = wide ? (box.width - (box.height * thumbWidth) / thumbHeight) / 2 : 0;
      const insetY = wide ? 0 : (box.height - (box.width * thumbHeight) / thumbWidth) / 2;
      clip = `inset(${insetY}px ${insetX}px)`;
    }
    const dx = centerX - (box.left + box.width / 2);
    const dy = centerY - (box.top + box.height / 2);
    const place = (x: number, y: number, scale: number) =>
      `translate(${dx + x}px, ${dy + y}px) scale(${scale * ratio})`;
    animations.push(
      card.animate(frames(place, cardSlots[k] ?? k, { opacity: 1, transform: "translate(0px, 0px) scale(1)" }, clip), {
        ...options,
        fill: "backwards",
      }),
    );
  });
  // Le fond s'efface quand la vague se disperse : la page apparaît derrière les miniatures.
  fadeBackdrop(hold, at(0.72));
  revealPage(at(0.72));
  return finish();
}

/** titleAs : « p » sur /recit, où le seul h1 de la page doit précéder les h2. */
export function HomeEditorial({ titleAs: Title = "h2" }: { titleAs?: "h2" | "p" } = {}) {
  const {
    data: { articles, recent, covers },
  } = useSuspenseQuery(homeEditorialQueryOptions);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [portrait, setPortrait] = useState(false);
  const [lightOpening, setLightOpening] = useState(false);
  const [intro, setIntro] = useState<"done" | "play" | "ready" | undefined>();
  const introInitialized = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 899px)");
    const update = () => setPortrait(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useLayoutEffect(() => {
    if (introInitialized.current) return;
    introInitialized.current = true;
    let seen = editorialIntroDone;
    try {
      seen ||= window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Le cache mémoire suffit si le stockage de session est indisponible.
    }
    editorialIntroDone = true;
    setLightOpening(shouldUseLightOpening());
    setIntro(seen ? "done" : window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "ready" : "play");
  }, []);
  useLayoutEffect(() => {
    if (intro !== "play") return;
    const stage = sectionRef.current?.querySelector<HTMLElement>(".editorial-stage");
    const opening = openingRef.current;
    if (!stage || !opening) return;
    // Sans script, l'écran s'efface seul au bout de 6 s : passé ce délai, on ne le rejoue pas.
    if (getComputedStyle(opening).visibility === "hidden") {
      setIntro("ready");
      return;
    }
    return playOpening(stage, opening, () => setIntro("ready"), lightOpening);
  }, [intro, lightOpening]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const isVideoMedia = (article: (typeof articles)[number]) =>
    article.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(article.image_url ?? "");
  const isVideoUrl = (cover: { image_url: string | null; media_type: string | null }) =>
    cover.media_type === "video" || /\.(mp4|mov|webm)(\?|$)/i.test(cover.image_url ?? "");
  const favorites = [...articles]
    .sort((a, b) => Number(!a.image_url || isVideoMedia(a)) - Number(!b.image_url || isVideoMedia(b)))
    .slice(0, EDITORIAL_COUNT);
  const featured = [
    ...favorites,
    ...recent.filter(
      (article) =>
        article.image_url && !isVideoMedia(article) && !favorites.some((favorite) => favorite.id === article.id),
    ),
  ].slice(0, EDITORIAL_COUNT);
  const selected = featured.find((article) => article.id === selectedId);
  useLayoutEffect(() => {
    if (intro === "ready" || intro === "done" || featured.length === 0) {
      window.dispatchEvent(new Event("mg-editorial-opening-end"));
    }
  }, [intro, featured.length]);
  const waveCovers = lightOpening
    ? []
    : covers
        .filter(
          (cover) => cover.image_url && !isVideoUrl(cover) && !featured.some((article) => article.id === cover.id),
        )
        .slice(0, WAVE_COVERS[portrait ? "portrait" : "desktop"]);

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

  // L'encart ne recouvre pas « Découvrir le profil » ni « Tout le portfolio » : il se ferme
  // quand le défilement les amène dessous.
  useEffect(() => {
    if (!selectedId) return;
    return subscribeScroll(() => {
      const cartel = document.getElementById("editorial-cartel")?.getBoundingClientRect();
      const links = sectionRef.current?.querySelectorAll<HTMLElement>(".editorial-discover a");
      if (!cartel || !links) return;
      for (const link of links) {
        const box = link.getBoundingClientRect();
        if (box.left < cartel.right && cartel.left < box.right && box.top < cartel.bottom && cartel.top < box.bottom) {
          setSelectedId(null);
          return;
        }
      }
    });
  }, [selectedId]);

  const close = () => {
    setSelectedId(null);
    triggerRef.current?.focus({ preventScroll: true });
  };

  if (featured.length === 0) return null;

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
      <div className="editorial-stage" style={{ "--editorial-rows": Math.ceil(featured.length / 2) } as CSSProperties}>
        {/* Écran d'ouverture : présent dans la page reçue du serveur avec le nom seul ; les
            miniatures ne s'ajoutent qu'au lancement de l'animation. */}
        {(intro === undefined || intro === "play") && (
          <div ref={openingRef} className="editorial-opening" aria-hidden="true">
            <span className="editorial-opening-bg" />
            <p className="editorial-opening-name">Mathys Gautier</p>
            {intro === "play" &&
              waveCovers.map((cover) => (
                <span key={cover.id} className="editorial-opening-thumb">
                  <img
                    src={cover.image_url ?? undefined}
                    alt=""
                    width={160}
                    height={100}
                    decoding="async"
                    fetchPriority="low"
                  />
                </span>
              ))}
          </div>
        )}
        <div className="editorial-intro-track">
          <div className="editorial-intro">
            <p className="eyebrow text-ocean">Mathys Gautier</p>
            <Title id="editorial-title" className="editorial-title mt-5 font-display leading-[0.95] tracking-tight">
              <span className="editorial-title-mask">
                <span className="editorial-title-line">{EDITORIAL_TITLE.lead} </span>
              </span>
              <span className="editorial-title-mask">
                <span className="editorial-title-line">
                  {EDITORIAL_TITLE.elision}
                  <span className="text-ocean">{EDITORIAL_TITLE.noun}</span>{" "}
                </span>
              </span>
              <span className="editorial-title-mask">
                <span className="editorial-title-line">
                  <span className="text-ocean">{EDITORIAL_TITLE.tail}</span>
                </span>
              </span>
            </Title>
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              Une sélection de reportages que j'ai réalisés.
              <br />
              Cliquez sur l'une des vignettes pour le découvrir.
            </p>
          </div>
        </div>

        <ol className="editorial-gallery" aria-label="Ma sélection">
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
                          Le Parisien
                          <span className="font-mono text-xs not-italic">Reportage vidéo ↗</span>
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

      {selected && (
        <aside
          id="editorial-cartel"
          aria-label="Article sélectionné"
          className="editorial-cartel glass fixed right-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-4 z-[45] max-h-[55svh] overflow-y-auto rounded-2xl p-5 shadow-lg min-[900px]:right-6 min-[900px]:bottom-8 min-[900px]:left-auto min-[900px]:z-10 min-[900px]:max-h-[min(38rem,70svh)] min-[900px]:w-80"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ocean">Le Parisien · Sélection</p>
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
