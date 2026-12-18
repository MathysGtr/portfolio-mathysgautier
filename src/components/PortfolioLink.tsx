import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

/** The home scene's link to the whole portfolio, shared with /recit. */
export function PortfolioLink({ className = "" }: { className?: string }) {
  return (
    <Link to="/portfolio" className={`no-link-underline inline-flex items-center gap-2 py-2 hover:text-ocean${className ? ` ${className}` : ""}`}>Tout le portfolio <ArrowUpRight className="h-3 w-3" aria-hidden="true" /></Link>
  );
}
