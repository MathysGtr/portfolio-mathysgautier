import { useRef } from "react";
import { HomeHighlights } from "@/components/HomeHighlights";
import { useInViewEach } from "@/hooks/use-story";

/** Chapitre « à la une » : HomeHighlights inchangé ; chaque article reçoit sa propre entrée. */
export function HighlightsStory() {
  const ref = useRef<HTMLDivElement | null>(null);
  useInViewEach(ref, "article");
  return (
    <div ref={ref} className="story-highlights mx-auto max-w-6xl px-6 pb-16 sm:pb-24">
      <HomeHighlights />
    </div>
  );
}
