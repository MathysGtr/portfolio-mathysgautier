import { recordContentView } from "@/lib/content-views";
import { AutoVideo } from "@/components/AutoVideo";
import type { Tables } from "@/integrations/supabase/types";
import { formatDateLabel } from "@/lib/utils";

export type Access = "Premium" | "Gratuit";

export interface Article {
  id?: string;
  title: string;
  excerpt: string;
  href: string;
  date: string; // ISO YYYY-MM-DD
  dateLabel: string;
  access: Access;
  favorite?: boolean;
  coauthor?: string;
  section?: "Articles" | "Dossiers";
  imageUrl?: string;
  imageCredit?: string;
  imageAlt?: string;
  mediaType?: "image" | "video";
  imageWidth?: number;
  imageHeight?: number;
}

/** Largeur d'affichage d'une miniature d'article, pour le choix de la ressource. */
export const ARTICLE_IMAGE_SIZES = "(min-width: 900px) 28vw, 90vw";

export type ArticleRow = Pick<
  Tables<"articles">,
  | "id" | "title" | "excerpt" | "href" | "date" | "section" | "access" | "favorite" | "coauthor"
  | "image_url" | "image_credit" | "image_alt" | "media_type" | "image_width" | "image_height"
>;

/** One database row → the card's article, shared by /portfolio and /recit. */
export function toArticle(r: ArticleRow): Article {
  return {
    id: r.id,
    title: r.title,
    excerpt: r.excerpt ?? "",
    href: r.href ?? "",
    date: r.date ?? "",
    dateLabel: formatDateLabel(r.date ?? ""),
    access: (r.access as Access | null) ?? "Gratuit",
    favorite: r.favorite ?? undefined,
    coauthor: r.coauthor ?? undefined,
    section: (r.section as "Articles" | "Dossiers" | null) ?? undefined,
    imageUrl: r.image_url ?? undefined,
    imageCredit: r.image_credit ?? undefined,
    imageAlt: r.image_alt ?? undefined,
    mediaType: (r.media_type as "image" | "video" | null) ?? "image",
    ...(r.image_width && r.image_height ? { imageWidth: r.image_width, imageHeight: r.image_height } : {}),
  };
}

export function ArticleCard({ a, isNew }: { a: Article; isNew?: boolean }) {
  return (
    <a
      href={a.href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => recordContentView("article", a.id)}
      onAuxClick={(e) => {
        if (e.button === 1) recordContentView("article", a.id);
      }}
      className="liquid-glass group flex h-full flex-col justify-between rounded-2xl p-6 micro-card hover:bg-secondary"
    >
      <div>
        <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          <span className="flex items-center gap-2">
            {a.dateLabel}
            {isNew && (
              <span className="rounded-full bg-ocean px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.2em] text-paper">
                Nouveau
              </span>
            )}
          </span>
          <span className="flex items-center gap-2">
            {a.favorite && (
              <span
                title="Coup de cœur"
                aria-label="Coup de cœur"
                className="text-base leading-none text-red-600 transition-transform duration-300 group-hover:scale-110"
              >
                ♥
              </span>
            )}
            <span className="rounded-full border border-border px-2 py-0.5">{a.access}</span>
          </span>
        </div>
        <h3 className="mt-5 font-serif text-xl leading-snug decoration-muted-foreground underline-offset-4 group-hover:underline">
          {a.title}
        </h3>
        {a.imageUrl ? (
          <figure className="mt-4">
            <div className="img-zoom-container overflow-hidden rounded-md border border-border bg-muted">
              {a.mediaType === "video" ? (
                <AutoVideo
                  src={a.imageUrl}
                  className="img-zoom block h-auto w-full"
                  ariaHidden
                  width={a.imageWidth ?? null}
                  height={a.imageHeight ?? null}
                />
              ) : (
                <img
                  src={a.imageUrl}
                  alt={a.imageAlt ?? ""}
                  loading="lazy"
                  width={a.imageWidth}
                  height={a.imageHeight}
                  sizes={ARTICLE_IMAGE_SIZES}
                  className="img-zoom block h-auto w-full"
                />
              )}
            </div>
            {a.imageCredit && (
              <figcaption className="mt-2 text-left text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
                Crédits : {a.imageCredit}
              </figcaption>
            )}
          </figure>
        ) : (
          <div aria-hidden="true" className="mt-4 flex aspect-[16/7] items-center justify-between overflow-hidden rounded-md border border-border bg-secondary/40 px-6 text-ocean">
            <span className="font-display text-5xl italic">MG</span>
            <span className="flex w-2/5 flex-col gap-3">
              <span className="h-px w-full bg-border" />
              <span className="h-px w-3/4 bg-border" />
              <span className="h-px w-full bg-border" />
            </span>
          </div>
        )}
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>

        {a.coauthor && <p className="mt-3 text-xs italic text-muted-foreground">Écrit avec {a.coauthor}</p>}
      </div>
      <p className="mt-6 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground decoration-muted-foreground underline-offset-4 transition-colors group-hover:text-ocean group-hover:underline">
        Lire l’article
      </p>
    </a>
  );
}
