import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { InstagramEmbed } from "@/components/InstagramEmbed";

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Mes réalisations — Mathys Gautier" },
      {
        name: "description",
        content:
          "Réalisations journalistiques de Mathys Gautier : datajournalisme au Parisien, reportages en PQR (Citoyens.com), vidéos Sciences Po TV et podcast Radio Germaine.",
      },
      { property: "og:title", content: "Mes réalisations — Mathys Gautier" },
      {
        property: "og:description",
        content: "Datajournalisme, PQR, vidéo et podcast — une sélection classée par expérience.",
      },
      { property: "og:url", content: "/portfolio" },
    ],
    links: [{ rel: "canonical", href: "/portfolio" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Portfolio de Mathys Gautier",
          url: "/portfolio",
          author: { "@type": "Person", name: "Mathys Gautier" },
          about: "Datajournalisme, PQR, vidéo et podcast",
        }),
      },
    ],
  }),
  component: Portfolio,
});

type Access = "Abonnés" | "Gratuit";

interface Article {
  title: string;
  excerpt: string;
  href: string;
  date: string; // ISO YYYY-MM-DD
  dateLabel: string;
  access: Access;
  favorite?: boolean;
  coauthor?: string;
  section?: "Articles" | "Dossiers";
}

// ---------- LE PARISIEN ----------
const parisien: Article[] = [
  {
    title:
      "Coupe du monde 2026 : des audiences qui font jeu égal avec celles des précédentes éditions malgré des horaires en décalé",
    excerpt:
      "Analyse des audiences TV du Mondial 2026, comparées aux précédentes éditions malgré des créneaux nord-américains.",
    href: "https://www.leparisien.fr/culture-loisirs/tv/coupe-du-monde-2026-des-audiences-qui-font-jeu-egal-avec-celles-des-precedentes-editions-malgre-des-horaires-en-decale-10-07-2026-LUJDHG4PHRH45EITBPFWOMSE7E.php",
    date: "2026-07-10",
    dateLabel: "10 juillet 2026",
    access: "Gratuit",
  },
  {
    title: "« On a un mois d’avance » : des niveaux de sécheresse jamais vus pour un mois de juillet en France",
    excerpt:
      "Cartographie de l’humidité des sols en France et lien avec le déficit de pluie depuis le mois d'avril - le tout accompagné de témoignages d'hydrologues.",
    href: "https://www.leparisien.fr/environnement/on-a-un-mois-davance-des-niveaux-de-secheresse-jamais-vus-pour-un-mois-de-juillet-en-france-09-07-2026-KFY4G6AUYZHHPFXUJNRXSX7XQQ.php",
    date: "2026-07-09",
    dateLabel: "9 juillet 2026",
    access: "Abonnés",
    favorite: true,
    coauthor: "Victor Alexandre",
  },
  {
    title: "Assistants parlementaires du RN : chronologie d’une affaire en 15 dates clés",
    excerpt:
      "Frise chronologique retraçant en 15 dates clés l’affaire des assistants parlementaires du Rassemblement national.",
    href: "https://www.leparisien.fr/politique/assistants-parlementaires-du-rn-chronologie-dune-affaire-en-15-dates-cles-08-07-2026-45JD7XIVMFCQVOUDLFLDXUT4B4.php",
    date: "2026-07-08",
    dateLabel: "8 juillet 2026",
    access: "Abonnés",
    coauthor: "Stanislas de Livonnière et Thomas Lecomte",
  },
  {
    title: "Réchauffement des mers françaises : un phénomène silencieux aux conséquences abyssales",
    excerpt:
      "/Récit-molette/ Long format data sur le réchauffement des eaux françaises et ses répercussions sur la biodiversité marine.",
    href: "https://www.leparisien.fr/environnement/rechauffement-des-mers-francaises-un-phenomene-silencieux-aux-consequences-abyssales-04-07-2026-PUKRJM4YG5DZXCTOR4LDTMOWS4.php",
    date: "2026-07-04",
    dateLabel: "4 juillet 2026",
    access: "Abonnés",
    favorite: true,
    coauthor: "Victor Alexandre et Stanislas de Livonnière",
  },
  {
    title: "Canicule : pourquoi les lignes régionales sont les principales victimes des suppressions de trains",
    excerpt:
      "Décryptage des suppressions de trains liées à la canicule et de la sur-représensation des lignes régionales.",
    href: "https://www.leparisien.fr/info-paris-ile-de-france-oise/transports/canicule-pourquoi-les-lignes-regionales-sont-les-principales-victimes-des-suppressions-de-trains-27-06-2026-Y2PQJZ4IRVE2DLAP2KAJEPHHOI.php",
    date: "2026-06-27",
    dateLabel: "27 juin 2026",
    access: "Abonnés",
    coauthor: "Victor Alexandre",
  },
  {
    title: "Canicule : habitez-vous dans un îlot de chaleur ?",
    excerpt:
      "Outil interactif permettant de savoir si sa résidence fait partie des îlots de chaleur urbains en Île-de-France.",
    href: "https://www.leparisien.fr/environnement/climat/canicule-habitez-vous-dans-un-ilot-de-chaleur-26-06-2026-ILEJAZXYB5EYTNFSZZ4RWH7ARU.php",
    date: "2026-06-26",
    dateLabel: "26 juin 2026",
    access: "Gratuit",
    coauthor: "Fabien Casaleggio et Victor Alexandre",
  },
  {
    title:
      "Canicule : Moyen-Orient, Afrique subsaharienne… où fait-il plus chaud qu’en France ailleurs dans le monde ?",
    excerpt:
      "Décryptage cartographique des régions du globe où le mercure surpasse la canicule française de juin 2026.",
    href: "https://www.leparisien.fr/meteo/canicule-moyen-orient-afrique-subsaharienne-de-quelles-regions-les-temperatures-de-cette-vague-de-chaleur-en-france-se-rapprochent-elles-24-06-2026-P6WUKQ6BV5DA5B27BMXE75BJAE.php",
    date: "2026-06-24",
    dateLabel: "24 juin 2026",
    access: "Gratuit",
    favorite: true,
    coauthor: "Victor Alexandre",
  },
  {
    title:
      "« Jusqu’à vingt minutes de route pour s’y rendre » : après les déserts médicaux, le spectre des déserts pharmaceutiques",
    excerpt:
      "Enquête data sur la fermeture des officines et l’émergence de nouveaux déserts pharmaceutiques en France.",
    href: "https://www.leparisien.fr/societe/sante/jusqua-vingt-minutes-de-route-pour-sy-rendre-apres-les-deserts-medicaux-le-spectre-des-deserts-pharmaceutiques-17-06-2026-FG2ZJWGW4JE7NIYPDJU3TCIWPI.php",
    date: "2026-06-17",
    dateLabel: "17 juin 2026",
    access: "Abonnés",
    favorite: true,
    coauthor: "Thomas Lecomte et Victor Alexandre",
  },
  {
    title:
      "Coupe du monde 2026 : climat, distance, jour de repos, quelles sont les équipes avantagées au premier tour ?",
    excerpt:
      "Décryptage data des conditions climatiques et logistiques du premier tour du Mondial pour chaque sélection, accompagné d'un module.",
    href: "https://www.leparisien.fr/sports/football/coupe-du-monde/coupe-du-monde-2026-climat-distance-jour-de-repos-quelles-sont-les-equipes-avantagees-au-premier-tour-12-06-2026-XG4L72N25VDDVAUUIDSZ3BU2MA.php",
    date: "2026-06-12",
    dateLabel: "12 juin 2026",
    access: "Abonnés",
    coauthor: "Victor Alexandre et Fabien Casaleggio",
  },
  {
    title: "Coupe du monde 2026 : le Mondialdoku, le jeu quotidien du Parisien qui va vous rendre accro",
    excerpt:
      "Mondialdoku - jeu quotidien, inspiré du Métrodoku, où il faut trouver le nom de joueurs à l'intersection de deux caractéristiques.",
    href: "https://www.leparisien.fr/sports/football/coupe-du-monde/coupe-du-monde-2026-le-mondialdoku-le-jeu-quotidien-du-parisien-qui-va-vous-rendre-accro-10-06-2026-PRN6B4ET5BEJ5O2JJ6AQ4X3KP4.php",
    date: "2026-06-10",
    dateLabel: "10 juin 2026",
    access: "Gratuit",
    coauthor: "Fabien Casaleggio",
  },
  {
    title: "+ 37,2 % sur un an : pourquoi les prix des forfaits mobiles s’envolent-ils ces derniers mois ?",
    excerpt: "Décryptage graphique de la flambée des forfaits mobiles et des stratégies des opérateurs français.",
    href: "https://www.leparisien.fr/economie/consommation/372-sur-un-an-pourquoi-les-prix-des-forfaits-mobiles-senvolent-ils-ces-derniers-mois-04-06-2026-I5R5IK2YQ5HSRNMTOJBT7XXUFE.php",
    date: "2026-06-04",
    dateLabel: "4 juin 2026",
    access: "Abonnés",
  },
  {
    title:
      "Choose France 2026 : des emplois vont-ils être créés près de chez vous ? Découvrez-le grâce à notre moteur de recherche",
    excerpt:
      "Moteur de recherche interactif recensant les emplois annoncés par les investisseurs étrangers au sommet de Versailles en juin 2026.",
    href: "https://www.leparisien.fr/economie/choose-france-2026-des-emplois-vont-ils-etre-crees-pres-de-chez-vous-decouvrez-le-grace-a-notre-moteur-de-recherche-02-06-2026-6BF7ITD525FENP5T5S3DMNDTL4.php",
    date: "2026-06-02",
    dateLabel: "2 juin 2026",
    access: "Gratuit",
    coauthor: "Fabien Casaleggio",
  },
  {
    title: "Guerre en Iran : savez-vous localiser les principales zones du conflit sur une carte ?",
    excerpt:
      "Quiz cartographique interactif pour situer les principaux fronts et sites frappés durant l’opération « Epic Fury ».",
    href: "https://www.leparisien.fr/international/iran/guerre-en-iran-savez-vous-localiser-les-principales-zones-du-conflit-sur-une-carte-30-05-2026-XYXLRDOT7BAQZA6HBWXJSYHKGQ.php",
    date: "2026-05-30",
    dateLabel: "30 mai 2026",
    access: "Gratuit",
    coauthor: "Victor Alexandre",
  },
  {
    title: "Vague de chaleur : votre ville a-t-elle suffisamment végétalisé son territoire ces dernières années ?",
    excerpt: "Outil interactif pour mesurer les efforts de végétalisation de sa commune.",
    href: "https://www.leparisien.fr/environnement/vague-de-chaleur-votre-ville-a-t-elle-suffisamment-vegetalise-son-territoire-ces-dernieres-annees-28-05-2026-Y7WEMIRQUZGO5CCUKCD6N642MY.php",
    date: "2026-05-28",
    dateLabel: "28 mai 2026",
    access: "Abonnés",
    favorite: true,
    coauthor: "Victor Alexandre et Fabien Casaleggio",
  },
  {
    title: "Tennis : connaissez-vous bien toutes les règles du jeu ?",
    excerpt: "Quiz publié à l’ouverture de Roland-Garros pour tester ses connaissances autour du règlement du tennis.",
    href: "https://www.leparisien.fr/sports/tennis/tennis-connaissez-vous-bien-toutes-les-regles-du-jeu-24-05-2026-UMF5ZAMEDZH6LJYAAGXBRXNBNY.php",
    date: "2026-05-24",
    dateLabel: "24 mai 2026",
    access: "Gratuit",
  },
  {
    title: "Prix des carburants : pourquoi paie-t-on son essence et son gazole moins cher à l’Ouest qu’à l’Est ?",
    excerpt:
      "Analyse cartographique de la fracture Est-Ouest des tarifs à la pompe en France, en pleine flambée des prix.",
    href: "https://www.leparisien.fr/economie/consommation/prix-des-carburants-pourquoi-paie-t-on-son-essence-et-son-gazole-moins-cher-a-louest-qua-lest-21-05-2026-WPWIWYMGEZBBBFGBYGU4KRYSSI.php",
    date: "2026-05-21",
    dateLabel: "21 mai 2026",
    access: "Gratuit",
    coauthor: "Victor Alexandre",
  },
  {
    title: "Ebola : où en est-on par rapport aux précédentes épidémies ?",
    excerpt: "Décryptage graphique de l'épidémie Ebola comparée aux flambées épidémiques précédentes.",
    href: "https://www.leparisien.fr/societe/sante/ebola-ou-en-est-on-par-rapport-aux-precedentes-epidemies-19-05-2026-PDKA6YGJZBFARKVKQRCHHJJV3A.php",
    date: "2026-05-19",
    dateLabel: "19 mai 2026",
    access: "Gratuit",
    coauthor: "Thomas Lecomte",
  },
];

// ---------- CITOYENS.COM ----------
const citoyens: Article[] = [
  {
    title:
      "Brique par brique, l’hôpital universitaire Mondor de Créteil conforte sa place dans le Grand Paris de la santé",
    excerpt:
      "Reportage au cœur de l’hôpital universitaire Mondor (UPEC), qui prépare l’avenir hospitalier du Val-de-Marne.",
    href: "https://94.citoyens.com/2025/brique-par-brique-lhopital-universitaire-mondor-de-creteil-conforte-sa-place-dans-le-grand-paris-de-la-sante,12-06-2025.html",
    date: "2025-06-12",
    dateLabel: "12 juin 2025",
    access: "Abonnés",
    favorite: true,
    section: "Articles",
  },
  {
    title: "Au cimetière parisien de Thiais, un hommage aux personnes qui ont donné leur corps à la science",
    excerpt:
      "Reportage lors d'une cérémonie organisée en mémoire des personnes ayant donné leur corps à la faculté de médecine.",
    href: "https://94.citoyens.com/2025/au-cimetiere-parisien-de-thiais-un-hommage-aux-personnes-qui-ont-donne-leur-corps-a-la-science,15-06-2025.html",
    date: "2025-06-15",
    dateLabel: "15 juin 2025",
    access: "Gratuit",
    favorite: true,
    section: "Articles",
  },
  {
    title: "L’école de voile itinérante jette l’ancre à la base nautique de Choisy-le-Roi",
    excerpt:
      "Immersion à bord de l’école de voile qui initie les jeunes Val-de-Marnais à la navigation sur des plans d'eau.",
    href: "https://94.citoyens.com/2025/lecole-de-voile-itinerante-jette-lancre-a-la-base-nautique-de-choisy-le-roi,17-06-2025.html",
    date: "2025-06-17",
    dateLabel: "17 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title: "“C’est la première fois que je vois une poule” : les gallinacées débarquent à Charenton-le-Pont",
    excerpt: "Reportage dans un parc de Charenton où des poules éveillent les enfants à la nature.",
    href: "https://94.citoyens.com/2025/cest-la-premiere-fois-que-je-vois-une-poule-les-gallinacees-debarquent-a-charenton-le-pont,19-06-2025.html",
    date: "2025-06-19",
    dateLabel: "19 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title: "Concours de cuisine : les collégiennes de Pantin vont défendre la France à Montréal",
    excerpt:
      "Portrait de trois collégiennes de Pantin sélectionnées pour représenter la France dans un concours culinaire international.",
    href: "https://94.citoyens.com/2025/concours-cuisine-les-collegiennes-de-pantin-vont-defendre-la-france-a-montreal,19-06-2025.html",
    date: "2025-06-19",
    dateLabel: "19 juin 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title: "Le Bus du Cœur des Femmes à Bobigny : pause santé pour toutes et dépistages gratuits",
    excerpt:
      "Reportage à Bobigny, où un bus itinérant propose dépistages cardiovasculaires et gynécologiques gratuits aux femmes.",
    href: "https://94.citoyens.com/2025/le-bus-du-coeur-des-femmes-a-bobigny-pause-sante-pour-toutes-et-depistages-gratuits,02-07-2025.html",
    date: "2025-07-02",
    dateLabel: "2 juillet 2025",
    access: "Gratuit",
    favorite: true,
    section: "Articles",
  },
  {
    title: "Piscine, sports, concerts, retransmissions… le château de Vincennes retrouve l’esprit des JO",
    excerpt: "Un an après les Jeux, le château de Vincennes se transforme en village estival populaire et sportif.",
    href: "https://94.citoyens.com/2025/piscine-sports-concerts-retransmissions-le-chateau-de-vincennes-retrouve-lesprit-des-jo,15-07-2025.html",
    date: "2025-07-15",
    dateLabel: "15 juillet 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title: "“L’eau est vraiment excellente” : la baignade en Marne a ouvert à Saint-Maur-des-Fossés",
    excerpt: "Couverture du lancement de la baignade en Marne, une première depuis près d’un siècle.",
    href: "https://94.citoyens.com/2025/leau-est-vraiment-excellente-la-baignade-en-marne-a-ouvert-a-saint-maur-des-fosses,16-07-2025.html",
    date: "2025-07-16",
    dateLabel: "16 juillet 2025",
    access: "Gratuit",
    section: "Articles",
  },
  {
    title: "Les gaziers en grève contre la fermeture du site d’acheminement GRDF au Kremlin-Bicêtre",
    excerpt: "Enquête sur la mobilisation des agents GRDF contre la fermeture d’un site stratégique du Val-de-Marne.",
    href: "https://94.citoyens.com/2025/les-gaziers-en-greve-contre-la-fermeture-du-site-dacheminement-grdf-au-kremlin-bicetre,12-06-2025.html",
    date: "2025-06-12",
    dateLabel: "12 juin 2025",
    access: "Abonnés",
    coauthor: "Cécile Dubois",
    section: "Dossiers",
  },
  {
    title: "Prolongement de la 18, nouvelle ligne 19… le métro prépare sa boucle de grande couronne en Île-de-France",
    excerpt: "Dossier sur les chantiers colossaux du Grand Paris Express et la future desserte de la grande couronne.",
    href: "https://94.citoyens.com/2025/prolongement-de-la-18-vers-nanterre-et-boissy-saint-leger-nouvelle-ligne-19-le-metro-prepare-sa-boucle-de-grande-couronne-en-ile-de-france,22-06-2025.html",
    date: "2025-06-22",
    dateLabel: "22 juin 2025",
    access: "Abonnés",
    coauthor: "Cécile Dubois",
    favorite: true,
    section: "Dossiers",
  },
];

// ---------- CHRONIQUE 2027 ----------
const chronique2027 = [
  {
    title: "Municipales 2026 : la réforme de la loi PLM",
    excerpt:
      "Capsule vidéo décryptant la réforme de la loi PLM en vue des élections municipales de 2026 à Paris, Lyon et Marseille.",
    reelUrl: "https://www.instagram.com/reel/DRaRPNzDvZY/",
  },
];

// ---------- ABROAD ----------
interface Episode {
  n: string;
  title: string;
  excerpt: string;
  apple: string;
  spotify: string;
  duration: string;
}

const abroad: Episode[] = [
  {
    n: "S3 · E1",
    title: "Multiplier les expériences professionnelles en 3A × États-Unis",
    excerpt: "Avec Sarah Laurent, retour sur une année américaine entre stages et découvertes.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000669524035",
    spotify: "https://open.spotify.com/episode/79R9xtWRAh0BJ2LUhDgLK7",
    duration: "27:02",
  },
  {
    n: "S3 · E2",
    title: "Dépasser la barrière linguistique (pt. 1) × Espagne",
    excerpt: "Avec Louna Ottavy, comment apprivoiser une nouvelle langue au quotidien.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000671077126",
    spotify: "https://open.spotify.com/episode/2UQSJJDoXxjtL8rAInag0p",
    duration: "34:15",
  },
  {
    n: "S3 · E3",
    title: "Dépasser la barrière linguistique (pt. 2) × Angleterre",
    excerpt: "Charlotte Martin raconte son immersion outre-Manche entre études et vie locale.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000672801888",
    spotify: "https://open.spotify.com/episode/4fZ8Z30GrSMaLEqWmVHMmN",
    duration: "24:56",
  },
  {
    n: "S3 · E4",
    title: "Voyager en 3A × Suède",
    excerpt: "Azra Ersevik partage ses road-trips et découvertes scandinaves durant son échange.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000674539133",
    spotify: "https://open.spotify.com/episode/2v4kPYuff1WjIXRueQwbha",
    duration: "23:29",
  },
  {
    n: "S3 · E5",
    title: "Partir au Moyen-Orient × Égypte",
    excerpt: "Amira Zargouni et Nathan Gombert reviennent sur leur année au Caire.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000676304025",
    spotify: "https://open.spotify.com/episode/1DxmxFWENG7BL3TjLe90uE",
    duration: "59:52",
  },
  {
    n: "S3 · E6",
    title: "Réaliser une année mixte × Pacifique Sud",
    excerpt: "Simon Delaveau raconte son année entre stages et exploration océanienne.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000677999643",
    spotify: "https://open.spotify.com/episode/2aMlUJ4XTLQaJGkF39wXei",
    duration: "24:04",
  },
  {
    n: "S3 · E7",
    title: "Partir en Asie centrale × Kirghizistan",
    excerpt: "Jacob Cabot évoque son échange dans un pays méconnu d’Asie centrale.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000678711236",
    spotify: "https://open.spotify.com/episode/3sj4ZQGoLSh2JYrU3aKvdF",
    duration: "30:35",
  },
  {
    n: "S3 · E8",
    title: "Les élections américaines vues par nos 3As",
    excerpt:
      "Lili Cordese, Cléophée Papon, Paloma Lilois et Liam Piorowicz décryptent la présidentielle US depuis le terrain.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000680356038",
    spotify: "https://open.spotify.com/episode/3EV4bybYt6nrHBL1DOcYHk",
    duration: "1:00:09",
  },
  {
    n: "S3 · E9",
    title: "Expliquer le succès des pays asiatiques (pt. 1) × Japon",
    excerpt: "Alix Pasqualini et Selin Acar racontent leur échange à Tokyo et Kyoto.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000681938973",
    spotify: "https://open.spotify.com/episode/470helGhIxo4BDaDiC92XS",
    duration: "43:56",
  },
  {
    n: "S3 · E10",
    title: "Partir en Océanie × Nouvelle-Zélande",
    excerpt: "Émilie Savy dévoile son année aux antipodes, entre paysages et culture maorie.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000683576298",
    spotify: "https://open.spotify.com/episode/6rqE3FU7QpX19g9xgxgQ5V",
    duration: "32:00",
  },
  {
    n: "S3 · E11",
    title: "Partir au Proche-Orient × Turquie",
    excerpt: "Sophie Brun et Sybille Douvillez partagent leur immersion à Istanbul.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000685415836",
    spotify: "https://open.spotify.com/episode/50CxR3IJaoFzVEa8HrXHjT",
    duration: "45:46",
  },
  {
    n: "S3 · E12",
    title: "Partir en Afrique de l’Ouest × Ghana et Sénégal",
    excerpt: "Zélie Barreteau et Salomé Chabert racontent deux échanges africains contrastés.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000690266404",
    spotify: "https://open.spotify.com/episode/3yZ9IdP3u6qKgf7h8tje5S",
    duration: "34:56",
  },
  {
    n: "S3 · E13",
    title: "L’œil des 3As — Catastrophes naturelles aux Philippines",
    excerpt: "Arthur Cailleau et Orane Longue témoignent des typhons vécus sur place.",
    apple: "https://podcasts.apple.com/fr/podcast/radio-germaine/id1439013432?i=1000695017799",
    spotify: "https://open.spotify.com/episode/0aXmoARKbuoSvebEJukOhG",
    duration: "23:56",
  },
  {
    n: "S3 · E14",
    title: "Expliquer le succès des pays asiatiques (pt. 2) × Chine",
    excerpt: "Anna Mazzei, Apolline Mutin, Aurélie Retory et Elsa Bourdonneau racontent leur année en Chine.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000698368670",
    spotify: "https://open.spotify.com/episode/4qOS6GjfpEdkdXpAiWtOtb",
    duration: "1:17:15",
  },
  {
    n: "S3 · E15",
    title: "Partir en Europe du Sud × Italie",
    excerpt: "Noé Viland, Léonard Im Bora, Mathéo Salot et Daphné Ozcelik célèbrent la dolce vita académique.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000700373491",
    spotify: "https://open.spotify.com/episode/4KevgbAVFdK9zu5w0IB33g",
    duration: "59:06",
  },
  {
    n: "S3 · E16",
    title: "Partir en Amérique latine × Road-trip en 3A",
    excerpt: "Zoé Gallou et Judith Guillemot racontent leur traversée du continent sud-américain.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000702306145",
    spotify: "https://open.spotify.com/episode/4CSrCRkjrVIjEBhIUm0d5c",
    duration: "39:55",
  },
  {
    n: "S3 · E17",
    title: "Partir en Amérique du Nord × Canada",
    excerpt: "Nathan Parlebas, Lydie Sommereisen, Maya Pinsolle et Pamina Piovesan racontent leurs mois canadiens.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000704103029",
    spotify: "https://open.spotify.com/episode/2VlT6K8cFJA60ufOKnURDc",
    duration: "1:03:20",
  },
  {
    n: "S3 · E18",
    title: "Partir en Afrique × Afrique du Sud",
    excerpt: "Angèle Sélémani, Rousslane Bahadori et Lidy Tuttle Pioche clôturent la saison depuis Le Cap.",
    apple: "https://podcasts.apple.com/fi/podcast/radio-germaine/id1439013432?i=1000705950763",
    spotify: "https://open.spotify.com/episode/5YZmzJkLHTxVREM1zGpjG1",
    duration: "49:42",
  },
];

function SectionHeader({
  eyebrow,
  title,
  place,
  period,
  intro,
}: {
  eyebrow: string;
  title: string;
  place?: string;
  period: string;
  intro?: string;
}) {
  return (
    <header className="border-t border-border pt-12">
      <p className="eyebrow">{eyebrow}</p>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-serif text-4xl leading-tight sm:text-5xl">{title}</h2>
        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{period}</p>
      </div>
      {place && <p className="mt-2 text-sm italic text-muted-foreground">{place}</p>}
      {intro && <p className="mt-6 max-w-2xl text-sm leading-relaxed text-foreground/80">{intro}</p>}
    </header>
  );
}

function ArticleCard({ a, isNew }: { a: Article; isNew?: boolean }) {
  return (
    <a
      href={a.href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col justify-between border border-border bg-background p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-secondary hover:shadow-[0_10px_30px_-20px_rgba(0,0,0,0.35)]"
    >
      <div>
        <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          <span className="flex items-center gap-2">
            {a.dateLabel}
            {isNew && (
              <span className="rounded-full bg-copper px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.2em] text-paper">
                Nouveau
              </span>
            )}
          </span>
          <span className="flex items-center gap-2">
            {a.favorite && (
              <span
                title="Coup de cœur"
                aria-label="Coup de cœur"
                className="text-base leading-none text-red-600 transition-transform duration-300 group-hover:scale-110"
              >
                ♥
              </span>
            )}
            <span className="rounded-full border border-border px-2 py-0.5">{a.access}</span>
          </span>
        </div>
        <h3 className="mt-5 font-serif text-xl leading-snug decoration-copper underline-offset-4 group-hover:underline">
          {a.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>
        {a.coauthor && <p className="mt-3 text-xs italic text-muted-foreground">Écrit avec {a.coauthor}</p>}
      </div>
      <p className="mt-6 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground decoration-copper underline-offset-4 transition-colors group-hover:text-copper group-hover:underline">
        Lire l’article
      </p>
    </a>
  );
}

function sortDesc(list: Article[]) {
  const byDateDesc = (a: Article, b: Article) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  const favs = list.filter((a) => a.favorite).sort(byDateDesc);
  const rest = list.filter((a) => !a.favorite).sort(byDateDesc);
  return [...favs, ...rest];
}

type Filter = "all" | "fav" | "gratuit" | "abonnes";

function InstagramEmbed({ url, title }: { url: string; title: string }) {
  useEffect(() => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.instagram.com/embed.js"]');
    if (!existing) {
      const s = document.createElement("script");
      s.src = "https://www.instagram.com/embed.js";
      s.async = true;
      document.body.appendChild(s);
    } else {
      // @ts-expect-error – Instagram provides this global once embed.js is loaded
      window.instgrm?.Embeds?.process?.();
    }
  }, [url]);

  const permalink = `${url}?utm_source=ig_embed&utm_campaign=loading`;

  return (
    <blockquote
      className="instagram-media"
      data-instgrm-captioned
      data-instgrm-permalink={permalink}
      data-instgrm-version="14"
      style={{
        background: "#FFF",
        border: 0,
        borderRadius: 3,
        boxShadow: "0 0 1px 0 rgba(0,0,0,0.5), 0 1px 10px 0 rgba(0,0,0,0.15)",
        margin: "1px auto",
        maxWidth: 540,
        minWidth: 280,
        padding: 0,
        width: "calc(100% - 2px)",
      }}
    >
      <div style={{ padding: 16 }}>
        <a href={permalink} target="_blank" rel="noopener noreferrer">
          {title} — voir cette publication sur Instagram
        </a>
      </div>
    </blockquote>
  );
}

function Portfolio() {
  const [filter, setFilter] = useState<Filter>("all");

  const newestHrefs = useMemo(() => {
    const all = [...parisien, ...citoyens];
    const sorted = [...all].sort((a, b) => (a.date < b.date ? 1 : -1));
    return new Set(sorted.slice(0, 3).map((a) => a.href));
  }, []);

  const applyFilter = (list: Article[]) => {
    if (filter === "fav") return list.filter((a) => a.favorite);
    if (filter === "gratuit") return list.filter((a) => a.access === "Gratuit");
    if (filter === "abonnes") return list.filter((a) => a.access === "Abonnés");
    return list;
  };

  const parisienList = useMemo(() => applyFilter(sortDesc(parisien)), [filter]);
  const citoyensArticles = useMemo(
    () => applyFilter(sortDesc(citoyens.filter((a) => a.section === "Articles"))),
    [filter],
  );
  const citoyensDossiers = useMemo(
    () => applyFilter(sortDesc(citoyens.filter((a) => a.section === "Dossiers"))),
    [filter],
  );

  const filterBtn = (value: Filter, label: React.ReactNode, active: string) => (
    <button
      type="button"
      onClick={() => setFilter(value)}
      className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-[0.18em] transition ${
        filter === value ? active : "border-border text-foreground/70 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-24">
      {/* ------- COVER ------- */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-background">
        <div className="absolute inset-x-0 top-0 h-px bg-copper" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-px bg-copper" aria-hidden />
        <div className="grid gap-8 px-8 py-14 sm:px-12 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <div>
            <p className="text-[0.65rem] uppercase tracking-[0.28em] text-copper">Portfolio</p>
            <h1 className="mt-6 font-serif text-5xl leading-[1.02] sm:text-6xl">
              Mes <em className="text-copper">réalisations</em>
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Du datajournalisme aux podcasts : une liste (presque) exhaustive de mes&nbsp; différentes productions
              parues !
            </p>
          </div>

          <div className="flex flex-col justify-center lg:col-span-2">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">Ils m’ont accueilli</p>
            <ul className="mt-5 flex flex-col gap-y-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-3">
              {[
                { alt: "Le Parisien", href: "#section-parisien" },
                { alt: "Sciences Po TV", href: "#section-chronique" },
                { alt: "Citoyens.com", href: "#section-citoyens" },
                { alt: "Radio Germaine", href: "#section-abroad" },
                { alt: "France Télévisions", href: "/parcours" },
              ].map((l, i, arr) => (
                <li key={l.alt} className="flex items-center gap-x-4">
                  <span aria-hidden className="inline text-copper/80 sm:hidden">
                    •
                  </span>
                  <a
                    href={l.href}
                    aria-label={`Aller à la section ${l.alt}`}
                    className="group inline-flex items-baseline font-serif text-lg leading-none transition hover:text-copper sm:text-xl"
                  >
                    <span className="border-b border-copper/30 transition group-hover:border-copper">{l.alt}</span>
                  </a>
                  {i < arr.length - 1 && (
                    <span aria-hidden className="hidden text-muted-foreground/60 sm:inline">
                      —
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ------- FILTRES ------- */}
      <div className="sticky top-0 z-30 mt-10 -mx-6 flex flex-wrap items-center gap-3 border-y border-border bg-background/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">Filtre</span>
        {filterBtn("all", "Tout", "border-foreground bg-foreground text-background")}
        {filterBtn(
          "fav",
          <>
            <span className={filter === "fav" ? "text-white" : "text-red-600"}>♥</span>
            Coups de cœur
          </>,
          "border-red-600 bg-red-600 text-white",
        )}
        {filterBtn("gratuit", "Gratuit", "border-foreground bg-foreground text-background")}
        {filterBtn("abonnes", "Abonnés", "border-foreground bg-foreground text-background")}
      </div>

      {/* ------- LE PARISIEN ------- */}
      <div id="section-parisien" className="mt-20 scroll-mt-24">
        <SectionHeader
          eyebrow="01 — Stage datajournalisme"
          title="Le Parisien"
          place="Service data et innovation"
          period="MAI 2026 — JUILLET 2026"
        />

        <div className="mt-10">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Articles</p>
          {parisienList.length === 0 ? (
            <p className="mt-4 text-sm italic text-muted-foreground">Aucun article ne correspond à ce filtre.</p>
          ) : (
            <ul className="mt-4 grid gap-px sm:grid-cols-2 lg:grid-cols-3">
              {parisienList.map((a) => (
                <li key={a.href}>
                  <ArticleCard a={a} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Retrouver toutes les publications sur{" "}
          <a
            href="https://www.leparisien.fr/auteur/mathys-gautier/"
            target="_blank"
            rel="noopener noreferrer"
            className="border-b border-foreground hover:opacity-70"
          >
            leparisien.fr/auteur/mathys-gautier
          </a>
        </p>
      </div>

      {/* ------- CHRONIQUE 2027 ------- */}
      {filter !== "fav" && filter !== "abonnes" && (
        <div id="section-chronique" className="mt-24 scroll-mt-24">
          <SectionHeader
            eyebrow="02 — CRÉATEUR DE CONTENU"
            title="Sciences Po TV"
            place="Chronique 2027"
            period="SEPT. 2025 — MAI 2026"
          />
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            {chronique2027.map((v) => (
              <article key={v.reelUrl} className="flex flex-col gap-4">
                <div className="flex justify-center">
                  <InstagramEmbed url={v.reelUrl} title={v.title} />
                </div>
              </article>
            ))}
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            Retrouver toutes les vidéos sur{" "}
            <a
              href="https://www.instagram.com/sciencespotv/"
              target="_blank"
              rel="noopener noreferrer"
              className="border-b border-foreground hover:opacity-70"
            >
              instagram.com/sciencespotv
            </a>
          </p>
        </div>
      )}

      {/* ------- CITOYENS.COM ------- */}
      <div id="section-citoyens" className="mt-24 scroll-mt-24">
        <SectionHeader eyebrow="03 — Stage PQR" title="Citoyens.com" period="JUIN 2025 — JUILLET 2025" />

        <div className="mt-10">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Articles</p>
          {citoyensArticles.length === 0 ? (
            <p className="mt-4 text-sm italic text-muted-foreground">Aucun article ne correspond à ce filtre.</p>
          ) : (
            <ul className="mt-4 grid gap-px sm:grid-cols-2 lg:grid-cols-3">
              {citoyensArticles.map((a) => (
                <li key={a.href}>
                  <ArticleCard a={a} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-12">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
            Dossiers co-écrits
          </p>
          {citoyensDossiers.length === 0 ? (
            <p className="mt-4 text-sm italic text-muted-foreground">Aucun dossier ne correspond à ce filtre.</p>
          ) : (
            <ul className="mt-4 grid gap-px sm:grid-cols-2">
              {citoyensDossiers.map((a) => (
                <li key={a.href}>
                  <ArticleCard a={a} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Retrouver l’ensemble des publications sur{" "}
          <a
            href="https://citoyens.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="border-b border-foreground hover:opacity-70"
          >
            citoyens.com
          </a>
        </p>
      </div>

      {/* ------- ABROAD ------- */}
      {filter !== "fav" && filter !== "abonnes" && (
        <div id="section-abroad" className="mt-24 scroll-mt-24">
          <SectionHeader
            eyebrow="04 — Producteur podcast"
            title="Radio Germaine"
            place="Abroad — Saison 3"
            period="SEPT. 2024 — MAI 2025"
          />
          <div className="mt-10 overflow-hidden border border-border">
            <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-6 py-4">
              <div>
                <p className="font-serif text-xl">Playlist</p>
                <p className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
                  {abroad.length} épisodes · Saison 3
                </p>
              </div>
              <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">Saison complète</span>
            </div>
            <ol>
              {abroad.map((ep, i) => (
                <li
                  key={ep.n}
                  className={`grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-secondary/50 sm:gap-6 ${
                    i !== abroad.length - 1 ? "border-b border-border" : ""
                  }`}
                >
                  <a
                    href={ep.apple}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground transition-colors hover:bg-foreground hover:text-background"
                    aria-label={`Écouter ${ep.title} sur Apple Podcasts`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </a>
                  <div className="min-w-0">
                    <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">{ep.n}</p>
                    <a
                      href={ep.apple}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block font-serif text-lg leading-snug hover:underline"
                    >
                      {ep.title}
                    </a>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{ep.excerpt}</p>
                  </div>
                  <div className="hidden shrink-0 flex-col items-end gap-1 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground sm:flex">
                    <span>{ep.duration}</span>
                    <a
                      href={ep.spotify}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-muted-foreground hover:border-foreground hover:text-foreground"
                    >
                      Spotify
                    </a>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            Retrouver tous les épisodes sur{" "}
            <a
              href="https://podcasts.apple.com/my/podcast/radio-germaine/id1439013432"
              target="_blank"
              rel="noopener noreferrer"
              className="border-b border-foreground hover:opacity-70"
            >
              Apple Podcasts — Radio Germaine
            </a>
          </p>
        </div>
      )}
    </section>
  );
}
