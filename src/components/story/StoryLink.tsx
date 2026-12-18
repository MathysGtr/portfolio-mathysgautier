import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { navItems } from "@/components/nav-items";

/** Closing link of a chapter: the page's own navigation label, never retyped, with a looping underline. */
export function StoryPageLink({ to }: { to: "/dataviz" }) {
  const label = navItems.find((item) => item.to === to)?.label;
  if (!label) return null;
  return (
    <Link to={to} className="story-loop-link no-link-underline inline-flex items-center gap-2 py-2 hover:text-ocean">
      {label} <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
    </Link>
  );
}
