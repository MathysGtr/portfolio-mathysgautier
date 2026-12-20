/** Titre et description de l'accueil, partagés par « / » et /recit. */
export const HOME_TITLE = "Mathys Gautier — Datajournaliste en devenir";
export const HOME_DESCRIPTION =
  "Mathys Gautier, en master à Sciences Po Paris, se forme au datajournalisme, à l’investigation, à l’OSINT et à l’analyse de données.";

/** Titre de la sélection : source unique du titre, de l'ouverture et du chapitre du récit. */
export const EDITORIAL_TITLE = { lead: "Ma sélection", elision: "d’", noun: "articles", tail: "data." } as const;
export const EDITORIAL_TITLE_TEXT = `${EDITORIAL_TITLE.lead} ${EDITORIAL_TITLE.elision}${EDITORIAL_TITLE.noun} ${EDITORIAL_TITLE.tail}`;
