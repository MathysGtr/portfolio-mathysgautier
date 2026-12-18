import { Fragment, type ReactNode } from "react";
import { splitPhrases } from "@/lib/story-phrases";

/**
 * Wraps the exact occurrences of `phrases` found in `text`. The text is never
 * retyped or changed: what `render` receives is a slice of `text`.
 */
export function wrapPhrases(
  text: string,
  phrases: readonly string[],
  render: (phrase: string, index: number) => ReactNode,
): ReactNode[] {
  return splitPhrases(text, phrases).map((part, at) =>
    part.phrase < 0 ? part.text : <Fragment key={at}>{render(part.text, part.phrase)}</Fragment>,
  );
}
