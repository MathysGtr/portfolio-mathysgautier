import type { Chart } from "@/components/redaction/sections/shared";

export type ProjectEditorValues = {
  title: string;
  publication_type: string;
  date_label: string;
  description: string;
  tools: string;
  display_order: string;
  is_published: boolean;
};

/** Both editorial sections persist exactly the same fields and attachments. */
export function projectEditorPayload(form: ProjectEditorValues, charts: Chart[]) {
  return {
    title: form.title.trim(),
    publication_type: form.publication_type.trim() || null,
    date_label: form.date_label.trim() || null,
    description: form.description.trim() || null,
    tools: form.tools.split(",").map((tool) => tool.trim()).filter(Boolean),
    charts: charts.map((chart) => ({ ...chart })),
    display_order: form.display_order ? Number(form.display_order) : null,
    is_published: form.is_published,
  };
}