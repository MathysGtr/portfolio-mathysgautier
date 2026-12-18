import type { ReactNode } from "react";
import { parseRichText, type RichNode } from "@/lib/sanitize";

function renderNodes(nodes: RichNode[]): ReactNode[] {
  return nodes.map((node, i) => {
    if (typeof node === "string") return node;
    if (node.tag === "br") return <br key={i} />;
    const children = renderNodes(node.children);
    if (node.tag === "a") {
      return (
        <a key={i} {...(node.href ? { href: node.href } : {})}>
          {children}
        </a>
      );
    }
    const Tag = node.tag;
    return <Tag key={i}>{children}</Tag>;
  });
}

/** Rend le texte riche de la rédaction en éléments React, sans HTML brut. */
export function RichText({ html, className }: { html: string | null | undefined; className?: string }) {
  return <span className={className}>{renderNodes(parseRichText(html))}</span>;
}
