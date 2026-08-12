import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://mathysgautier.com";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  lastmod?: string;
}

const validateEntry = (entry: SitemapEntry): boolean => {
  return (
    typeof entry.path === "string" &&
    entry.path.startsWith("/") &&
    !entry.path.includes(" ") &&
    !entry.path.includes("//")
  );
};

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const entries: SitemapEntry[] = [
            { path: "/", changefreq: "weekly", priority: "1.0", lastmod: "2026-08-12" },
            { path: "/portfolio", changefreq: "weekly", priority: "0.9", lastmod: "2026-08-12" },
            { path: "/projets", changefreq: "monthly", priority: "0.7", lastmod: "2026-08-12" },
            { path: "/dataviz", changefreq: "monthly", priority: "0.7", lastmod: "2026-08-12" },
            { path: "/parcours", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-12" },
            { path: "/contact", changefreq: "yearly", priority: "0.5", lastmod: "2026-08-12" },
            // Note : /redaction/ et /dashboard/ sont exclues (voir robots.txt)
          ];

          const validEntries = entries.filter(validateEntry);

          const urls = validEntries.map((e) =>
            [
              `  <url>`,
              `    <loc>${BASE_URL}${e.path}</loc>`,
              e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
              e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
              e.priority ? `    <priority>${e.priority}</priority>` : null,
              `  </url>`,
            ]
              .filter(Boolean)
              .join("\n"),
          );

          const xml = [
            `<?xml version="1.0" encoding="UTF-8"?>`,
            `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
            ...urls,
            `</urlset>`,
          ].join("\n");

          return new Response(xml, {
            headers: {
              "Content-Type": "application/xml",
              "Cache-Control": "public, max-age=86400",
            },
          });
        } catch (error) {
          console.error("Error generating sitemap:", error);
          return new Response("Error generating sitemap", { status: 500 });
        }
      },
    },
  },
});
