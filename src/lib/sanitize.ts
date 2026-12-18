import { decodeHTML } from "entities";

/**
 * Texte riche du parcours : analysé en arbre puis rendu en éléments React (jamais en HTML brut).
 * Seules les balises complètes de la liste blanche deviennent des éléments ; tout le reste,
 * y compris une balise non terminée, reste du texte que React échappe.
 */
export type RichTag = "a" | "p" | "strong" | "em" | "br";
export type RichNode = string | { tag: RichTag; href?: string; children: RichNode[] };

const ALLOWED: ReadonlySet<string> = new Set<RichTag>(["a", "p", "strong", "em", "br"]);
/** Balises dont le contenu est retiré avec elles. */
const DROPPED = new Set(["script", "style", "iframe", "noscript", "template", "svg", "math", "title", "textarea"]);
const MAX_DEPTH = 8;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s[^<>]*)?)>/g;
const HREF = /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;

export function safeHref(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const value = decodeHTML(raw).trim();
  // Les navigateurs ignorent les caractères de contrôle dans un schéma (« java\tscript: »).
  if (/[\u0000-\u001f\u007f]/.test(value)) return undefined;
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(value) ? value : undefined;
}

export function parseRichText(html: string | null | undefined): RichNode[] {
  if (!html) return [];
  const root: RichNode[] = [];
  const stack: { tag: RichTag; children: RichNode[] }[] = [];
  let skip: string | null = null;
  let last = 0;

  const target = () => stack[stack.length - 1]?.children ?? root;
  const text = (raw: string) => {
    if (raw && !skip) target().push(decodeHTML(raw));
  };
  const closeUpTo = (tag: string) => {
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i]?.tag === tag) {
        stack.length = i;
        return;
      }
    }
  };

  for (const match of html.matchAll(TAG)) {
    text(html.slice(last, match.index));
    last = match.index + match[0].length;
    const closing = match[1] === "/";
    const tag = (match[2] ?? "").toLowerCase();
    const attrs = match[3] ?? "";

    if (skip) {
      if (closing && tag === skip) skip = null;
      continue;
    }
    if (DROPPED.has(tag)) {
      if (!closing && !attrs.trimEnd().endsWith("/")) skip = tag;
      continue;
    }
    if (!ALLOWED.has(tag)) continue;
    if (closing) {
      closeUpTo(tag);
      continue;
    }
    if (tag === "br") {
      target().push({ tag: "br", children: [] });
      continue;
    }
    if (tag === "p") closeUpTo("p");
    if (stack.length >= MAX_DEPTH) continue;

    const href = tag === "a" ? safeHref(HREF.exec(attrs)?.slice(1).find((v) => v !== undefined)) : undefined;
    const node = { tag: tag as RichTag, children: [] as RichNode[], ...(href ? { href } : {}) };
    target().push(node);
    stack.push(node);
  }
  text(html.slice(last));
  return root;
}
