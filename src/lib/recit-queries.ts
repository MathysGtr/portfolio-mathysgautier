import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toArticle, type Article } from "@/components/ArticleCard";
import type { DatavizProject } from "@/components/DatavizParts";
import type { EntryRow } from "@/components/ParcoursParts";
import { CAREER_SLUGS, careerBlocks, type CareerBlocks } from "@/lib/story-career";

/* Light reads for the story chapters: five articles, one dataviz project, and the
   published entries of the four CV categories. The full page queries stay with their own pages. */

export type RecitChapters = {
  articles: Article[];
  project: DatavizProject | null;
  /** Experiences, then formations, in the order of /parcours. */
  career: CareerBlocks<EntryRow>;
};

export const recitChaptersQueryOptions = queryOptions({
  queryKey: ["recit-chapters"],
  queryFn: async (): Promise<RecitChapters> => {
    const [articlesRes, projectRes, entriesRes, categoriesRes] = await Promise.all([
      supabase
        .from("articles")
        .select("id,title,excerpt,href,date,outlet,section,access,favorite,coauthor,image_url,image_credit,image_alt,media_type,image_width,image_height")
        .eq("is_published", true)
        .order("favorite", { ascending: false })
        .order("date", { ascending: false })
        .limit(5),
      supabase
        .from("dataviz_projects")
        .select("id,title,publication_type,date_label,description,tools,charts")
        .eq("is_published", true)
        .order("display_order", { ascending: true, nullsFirst: false })
        .limit(1),
      supabase
        .from("parcours_entries")
        .select("id,category,period,duration,role,place,type,city,logo_url,logo_alt,bullets,href,display_order")
        .eq("is_published", true)
        .in("category", CAREER_SLUGS)
        .order("display_order", { ascending: true }),
      supabase
        .from("parcours_categories")
        .select("slug,label,display_order")
        .in("slug", CAREER_SLUGS)
        .order("display_order", { ascending: true }),
    ]);
    if (articlesRes.error) throw articlesRes.error;
    if (projectRes.error) throw projectRes.error;
    if (entriesRes.error) throw entriesRes.error;
    if (categoriesRes.error) throw categoriesRes.error;

    const project = projectRes.data?.[0];
    return {
      articles: (articlesRes.data ?? []).map(toArticle),
      project: project
        ? {
            id: project.id,
            title: project.title,
            publication_type: project.publication_type,
            date_label: project.date_label,
            description: project.description,
            tools: (project.tools ?? []) as string[],
            charts: (Array.isArray(project.charts) ? project.charts : []) as unknown as DatavizProject["charts"],
          }
        : null,
      career: careerBlocks(categoriesRes.data ?? [], (entriesRes.data ?? []) as EntryRow[]),
    };
  },
});
