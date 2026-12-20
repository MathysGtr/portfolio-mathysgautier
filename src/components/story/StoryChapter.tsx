import { useRef, type ReactNode } from "react";
import { EDITORIAL_TITLE_TEXT } from "@/lib/home-meta";
import { useChapterProgress, useInView, usePinProgress } from "@/hooks/use-story";

/** Shared with ChapterNav. Labels are existing site strings, never reworded. */
export const STORY_CHAPTERS = [
  { id: "ouverture", label: EDITORIAL_TITLE_TEXT },
  { id: "profil", label: "Datajournaliste en devenir" },
  { id: "a-la-une", label: "À la une" },
  { id: "portfolio", label: "Portfolio" },
  { id: "dataviz", label: "Dataviz" },
  { id: "parcours", label: "Parcours" },
  { id: "contact", label: "Contact" },
] as const;

export type StoryChapterId = (typeof STORY_CHAPTERS)[number]["id"];

export function StoryChapter({
  id,
  index,
  label,
  tone = "paper",
  pinned = false,
  fadeOut = false,
  children,
}: {
  id: string;
  index: number;
  label: string;
  tone?: "paper" | "night";
  pinned?: boolean;
  /** Fades the end of the chapter into the next background while it leaves (--p-out). */
  fadeOut?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useInView(ref);
  useChapterProgress(ref, { enabled: !pinned });
  usePinProgress(ref, { enabled: pinned });
  const labelId = `${id}-chapitre`;

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={labelId}
      data-tone={tone}
      data-chapter={index}
      data-pinned={pinned ? "true" : undefined}
      data-fade={fadeOut ? "out" : undefined}
      className={`story-chapter${tone === "night" ? " tone-night" : ""}`}
    >
      <span id={labelId} className="sr-only">
        {label}
      </span>
      {pinned ? <div className="story-pin">{children}</div> : children}
    </section>
  );
}
