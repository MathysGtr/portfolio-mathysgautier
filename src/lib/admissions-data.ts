/* Données et textes du graphique Datawrapper « Répartition des admis en DUT/BUT "Service" » (source : MESRE). */

export const ADMISSIONS_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const;

export type LabelSide = "above" | "below" | "left" | "right";

export const ADMISSIONS_SERIES: {
  name: string;
  color: string;
  values: number[];
  /** Position de chaque étiquette de valeur, comme sur le graphique d'origine (2025 non étiqueté). */
  sides: LabelSide[];
}[] = [
  {
    name: "Générale",
    color: "#2d5d77",
    values: [53.7, 52.1, 52.9, 44.5, 42, 42.5, 41, 40.2],
    sides: ["left", "below", "right", "above", "above", "above", "below"],
  },
  {
    name: "Technologique",
    color: "#4a9fc9",
    values: [29.6, 30.3, 31, 40.1, 40.9, 41.1, 43.8, 42.8],
    sides: ["left", "above", "below", "below", "below", "below", "above"],
  },
  {
    name: "Autres candidats",
    color: "#b9302a",
    values: [15.1, 16.1, 14.7, 14.2, 15.9, 15, 13.8, 15.2],
    sides: ["left", "above", "above", "above", "above", "above", "above"],
  },
  {
    name: "Professionnelle",
    color: "#e98f2e",
    values: [1.5, 1.5, 1.4, 1.2, 1.2, 1.4, 1.5, 1.6],
    sides: ["left", "above", "above", "above", "above", "above", "above"],
  },
];

export const ADMISSIONS_TITLE = 'Répartition des admis en DUT/BUT "Service", par filière';
export const ADMISSIONS_SUBTITLE =
  "Les effets de la réforme de 2021, remplaçant le DUT par le BUT.";
export const ADMISSIONS_NOTE =
  "En gris, mise en place de la réforme du DUT (2 ans) avec la création du BUT (3 ans). Les conditions de recrutement sont également revues puisque, dans chaque académie, 50 % de places sont désormais réservées aux bacheliers technologiques pour les BUT de spécialité proche.";
export const ADMISSIONS_CREDIT = "Chart: Mathys Gautier • Source: MESRE";
