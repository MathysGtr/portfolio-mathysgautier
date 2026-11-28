import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { projectEditorPayload } from "./editor-project";
import { normalizeSiteUrl, normalizeDatawrapperUrl } from "../components/redaction/sections/shared";

const form = {
  title: "Projet académique",
  publication_type: "Concours de datavisualisation",
  date_label: "Novembre 2026",
  description: "Analyse de données publiques",
  tools: "RStudio, Datawrapper",
  display_order: "2",
  is_published: false,
};

describe("shared Dataviz and Projets editor", () => {
  it("stores every Dataviz field for a project", () => {
    assert.deepEqual(projectEditorPayload(form, []), {
      title: "Projet académique",
      publication_type: "Concours de datavisualisation",
      date_label: "Novembre 2026",
      description: "Analyse de données publiques",
      tools: ["RStudio", "Datawrapper"],
      charts: [],
      display_order: 2,
      is_published: false,
    });
  });

  it("keeps multiple Datawrapper and website attachments, including captions and heights", () => {
    const charts = [
      { kind: "chart" as const, url: "https://datawrapper.dwcdn.net/TLURu/2/", title: "Répartition", height: 420, caption: "Graphique" },
      { kind: "site" as const, url: "https://mathysgtr.github.io/odissee-defi-3_gautier-hislers/", title: "Odissé", height: 600, caption: "Aperçu du projet" },
    ];
    assert.deepEqual(projectEditorPayload(form, charts).charts, charts);
  });

  it("retains HTTPS and Datawrapper destination validation", () => {
    assert.equal(normalizeSiteUrl("javascript:alert(1)"), null);
    assert.equal(normalizeSiteUrl("https://user:password@example.com/"), null);
    assert.equal(normalizeSiteUrl("http://example.com/"), null);
    assert.equal(normalizeDatawrapperUrl("https://example.com/"), null);
    assert.equal(normalizeDatawrapperUrl("https://datawrapper.dwcdn.net/TLURu/2/"), "https://datawrapper.dwcdn.net/TLURu/2/");
  });
});