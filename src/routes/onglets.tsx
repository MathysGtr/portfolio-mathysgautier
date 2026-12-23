import { createFileRoute, Link } from "@tanstack/react-router";
import identiteUrl from "@/assets/portrait-637w.webp";
import { highlightsQueryOptions } from "@/components/HomeHighlights";
import { HomeEditorial, homeEditorialQueryOptions } from "@/components/HomeEditorial";
import { HomeProfile } from "@/components/HomeProfile";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/home-meta";

export const Route = createFileRoute("/onglets")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: HOME_TITLE },
      {
        name: "description",
        content:
          HOME_DESCRIPTION,
      },
      { name: "robots", content: "noimageindex" },
      { property: "og:title", content: HOME_TITLE },
      {
        property: "og:description",
        content:
          HOME_DESCRIPTION,
      },
      { property: "og:url", content: "https://mathysgautier.com/onglets" },
      { property: "og:site_name", content: "Mathys Gautier, portfolio" },
    ],

    links: [
      { rel: "canonical", href: "https://mathysgautier.com/onglets" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Mathys Gautier",
          jobTitle: "Datajournaliste",
          url: "https://mathysgautier.com/",
          image: `https://mathysgautier.com${identiteUrl}`,
          description:
            HOME_DESCRIPTION,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: HOME_TITLE,
          url: "https://mathysgautier.com/",
        }),
      },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(highlightsQueryOptions),
      context.queryClient.ensureQueryData(homeEditorialQueryOptions),
    ]);
  },
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-5xl px-6 py-24 text-sm">
      {error instanceof Error ? error.message : "Une erreur est survenue."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-5xl px-6 py-24 text-sm">Contenu introuvable.</div>
  ),
  component: Home,
});

function Home() {
  return (
    <>
    <HomeEditorial />
    <HomeProfile />
    </>
  );
}
