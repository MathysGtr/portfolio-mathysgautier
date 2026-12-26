/* Données du graphique Parcoursup du chapitre « dataviz » du récit.
   Valeurs, titre, description et source repris tels quels du graphique Datawrapper
   « Répartition des admis en DUT/BUT « Service », par filière » (datawrapper.dwcdn.net/TLURu). */

export type LabelSide = "left" | "right" | "above" | "below";

export const ADMISSIONS_TITLE = "Répartition des admis en DUT/BUT « Service », par filière";
export const ADMISSIONS_SUBTITLE = "Les effets de la réforme de 2021, remplaçant le DUT par le BUT.";
export const ADMISSIONS_NOTE = "";
export const ADMISSIONS_CREDIT = "Source : MESRE";

export const ADMISSIONS_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

export type AdmissionsSeries = {
  name: string;
  color: string;
  values: number[];
  sides: LabelSide[];
};

export const ADMISSIONS_SERIES: AdmissionsSeries[] = [
  {
    name: "Filière générale",
    color: "var(--ocean-700)",
    values: [53.7, 52.1, 52.9, 44.5, 42, 42.5, 41, 40.2],
    sides: ["above", "above", "above", "above", "above", "above", "above", "above"],
  },
  {
    name: "Filière technologique",
    color: "var(--ocean-400)",
    values: [29.6, 30.3, 31, 40.1, 40.9, 41.1, 43.8, 42.8],
    sides: ["below", "below", "below", "below", "below", "below", "below", "below"],
  },
  {
    name: "Autres candidats",
    color: "var(--stone)",
    values: [15.1, 16.1, 14.7, 14.2, 15.9, 15, 13.8, 15.2],
    sides: ["below", "below", "below", "below", "below", "below", "below", "below"],
  },
  {
    name: "Filière professionnelle",
    color: "var(--ink)",
    values: [1.5, 1.5, 1.4, 1.2, 1.2, 1.4, 1.5, 1.6],
    sides: ["above", "above", "above", "above", "above", "above", "above", "above"],
  },
];
