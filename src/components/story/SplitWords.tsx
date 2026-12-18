import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";

/**
 * Wraps each word in a mask for the word-by-word entrance. Deterministic: the
 * same children always give the same markup. Regular spaces stay between the
 * words, non-breaking spaces stay inside their word, <br /> and inline elements
 * (italics) are preserved.
 */
export function SplitWords({
  children,
  decorate,
  variant = "mask",
}: {
  children: ReactNode;
  /** Optional text-free graphic placed behind word `index` (0-based). */
  decorate?: (index: number) => ReactNode;
  /** "mask": words rise from a mask. "redact": each word sits under a bar that lifts. */
  variant?: "mask" | "redact";
}) {
  let count = 0;
  const split = (node: ReactNode, path: string): ReactNode =>
    Children.map(node, (child, position) => {
      const key = `${path}.${position}`;
      if (typeof child === "string" || typeof child === "number") {
        return String(child)
          .split(/([ \t\n\r]+)/)
          .map((part, at) => {
            if (!part) return null;
            if (/^[ \t\n\r]+$/.test(part)) return part;
            const index = count++;
            const style = { "--i": index } as CSSProperties;
            return (
              <span className={variant === "redact" ? "story-redact story-redact-word" : "story-word"} style={variant === "redact" ? style : undefined} data-i={index} key={`${key}.${at}`}>
                {decorate?.(index)}
                <span style={style}>{part}</span>
              </span>
            );
          });
      }
      if (isValidElement(child)) {
        const element = child as ReactElement<{ children?: ReactNode }>;
        if (element.type === "br" || element.props.children == null) return element;
        return cloneElement(element, { key }, split(element.props.children, key));
      }
      return child;
    });
  return <>{split(children, "w")}</>;
}
