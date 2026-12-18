import { BarChart3, FolderOpen, Home, Mail, Newspaper, Route as RouteIcon, type LucideIcon } from "lucide-react";

/** The site's navigation, also the source of the page labels reused by /recit. */
export const navItems: ReadonlyArray<{
  to: string;
  label: string;
  icon: LucideIcon;
}> = [
  { to: "/", label: "Accueil", icon: Home },
  { to: "/portfolio", label: "Portfolio", icon: Newspaper },
  { to: "/projets", label: "Projets", icon: FolderOpen },
  { to: "/dataviz", label: "Dataviz", icon: BarChart3 },
  { to: "/parcours", label: "Parcours", icon: RouteIcon },
  { to: "/contact", label: "Contact", icon: Mail },
];
