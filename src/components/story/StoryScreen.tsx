import { useRef, type ReactNode } from "react";
import { useChapterProgress, useInView } from "@/hooks/use-story";

/** Part of a chapter with its own entrance (data-in) and its own --p / --p-in / --p-out. */
export function StoryScreen({ className, rootMargin, children }: { className: string; rootMargin?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useInView(ref, rootMargin ? { rootMargin } : {});
  useChapterProgress(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
