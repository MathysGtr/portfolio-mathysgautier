# Corrections ciblées

## Appareil de secours — 2 janvier 2027
- [x] Permettre l’ajout d’un second appareil et son choix à la connexion.
- [x] Confirmer chaque désactivation, avec avertissement pour le dernier appareil.
- [ ] Vérifier la compilation signalée ; aucun test ni contrôle visuel demandé.

## Dépendances — 2 janvier 2027
- [x] Lancer bun audit fix et fixer Vite à 8.1.7 minimum.
- [x] Relever typescript-eslint pour corriger les alertes minimatch ; audit final : 42 alertes supprimées, aucune critique ou élevée.
- [ ] Corriger l’alerte modérée esbuild transitive de drizzle-kit : attend une version amont compatible ; la dernière version publiée conserve la dépendance vulnérable. Aucun contournement forcé.

## Hébergement et ouverture — 1 janvier 2027
- [x] Aligner les informations d’hébergement des deux pages juridiques sur la région technique vérifiée.
- [x] Transmettre les requêtes publiques du serveur au navigateur sans inclure les données privées.
- [x] Limiter l’ouverture à 2 secondes, une fois par session d’onglet, interrompue au clic/défilement.
- [x] Attendre la fin de l’ouverture avant le premier affichage du bandeau cookies.
- [x] Journal de compilation : build OK ; aucun test ni capture demandé.

## Décoration du profil — 1 janvier 2027
- [x] Remplacer les bulles de « croiser » par le même soulignement que « Fouiller » ; préférence mise à jour.

## Titres, Parcours et navigation — 1 janvier 2027
- [x] Retirer l’italique des titres dans les deux vues, sans modifier le texte courant.
- [x] Présenter les formations puis journalisme, bénévolat médias et autres expériences ; garder séparation et vague.
- [x] Afficher les lieux sur les vignettes du récit seulement.
- [x] Masquer le dock mobile en descendant et le réafficher en remontant.
- [x] Journal de compilation : build OK ; aucun test ni capture exécuté.

## Échéance et titre de sélection
- [x] Ajouter un calendrier français pour l’échéance facultative du formulaire, sans modifier l’envoi.
- [x] Retirer l’italique et augmenter légèrement la taille du titre de sélection, en conservant textes, lignes et couleurs.

## Ajustements approuvés du 31 décembre
- [x] Remplacer la croix derrière « croiser » par deux cercles discrets ; préférence enregistrée.
- [x] Versionner les icônes existantes pour renouveler les demandes des navigateurs.
- [x] Relier les quatre cases du récit à Contact avec l’objet présélectionné, sans changer Onglets.
- [ ] Mettre à jour le site externe et l’aperçu Google : attend le redéploiement Cloudflare du propriétaire et une nouvelle exploration Google.

## Contact : effacement et hébergement
- [x] Préciser que les messages de plus de 12 mois sont effacés à l’ouverture de la Rédaction, sans tâche quotidienne.
- [x] Vérifier la compilation après la correction des textes (journal : build OK).
- [ ] Confirmer l’envoi sur mathysgautier.com : attend un hébergement disposant des accès serveur nécessaires ; la clé privilégiée de Lovable Cloud n’est pas exportable.

## Navigation et contrôles actuels
- [x] Confier à l’accordéon le défilement vers les articles visibles et repliés, depuis la recherche et les liens directs.
- [x] Actualiser visual-check, text-check et test-home-* pour Scrollytelling à / et Onglets à /onglets, en conservant les modifications existantes.
- [x] Lire le résultat de compilation et enregistrer les changements ; scripts de contrôle non exécutés, selon le choix confirmé.

## Sécurité sélectionnée
- [x] Protéger les lectures de brouillons et fichiers privés par la double authentification.
- [x] Vérifier la session active avant l’import des métadonnées, même avec un ancien jeton signé.
- [ ] Restreindre les destinations de l’import automatique : confirmation et liste des médias attendues.
- [x] Vérifier les tests, les politiques et l’absence de changement visuel ; mettre à jour les deux signalements corrigés.

- [x] Revérifier le retrait des médias publics sans redirection signée.
- [x] Remplacer les aperçus privés signés par des aperçus locaux révoqués à la déconnexion.

## Priorités de l’audit
- [x] Vérifier les accès publics, les secrets, les compteurs et les en-têtes.
- [x] Charger les contenus tiers uniquement sur demande explicite.
- [x] Rendre le téléphone facultatif, nettoyer les extraits et les liens, préciser la confidentialité.
- [x] Optimiser le cache sûr et le rendu replié du portfolio ; ajouter Dependabot.
- [x] Vérifier DNS/TLS et documenter les réglages externes nécessitant l’accès aux comptes.
- [x] Tester les parcours et consigner les résultats.
- [ ] Activer TLS minimum 1.2, DNSSEC et protections email : accès Cloudflare/registrar requis.
- [ ] Vérifier 2FA/passkeys, verrou du domaine, secret scanning et compression : accès aux comptes externes requis.
- [ ] Déployer sur Cloudflare et mesurer le nouveau poids initial : déploiement externe requis.

- [x] Aligner le formulaire Projets sur Dataviz et vérifier l'enregistrement des champs et pièces jointes.

- [x] Garder les images visibles et exclure leur indexation via les consignes aux moteurs.
- [x] Clarifier la restriction du stockage public signalée : images conservées, accès après dépublication borné à 2 minutes, limite expliquée dans le bilan.

- [x] 2.1 Bandeaux de médias opaques.
- [x] 2.2 Repère éditorial sur les articles sans image.
- [x] 3.1 Libellé de repli explicite et chevron.
- [x] 3.2 Copie de l’adresse avec confirmation.
- [x] 3.3 Ouverture des sites et graphiques dans un nouvel onglet.

- [x] 1.1 Masquer les vignettes décoratives aux lecteurs d’écran.
- [x] 1.2 Garder le lecteur accessible devant les cookies et au-dessus du dock mobile.
- [x] 1.3 Refléter l’épisode sélectionné et réinitialiser son bouton à la fermeture.
- [x] 1.4 Retirer la directive navigateur non reconnue.
- [x] 1.5 Anticiper l’apparition des articles dans les deux variantes de fondu.
## Nettoyage sans changement visible
- [x] Supprimer les imports, utilitaires et calculs non utilisés identifiés.
- [x] Vérifier les tests, les pages publiques et les onglets de rédaction.

## Recherche et statistiques allégées
- [x] Remplacer Fuse par le moteur natif de cmdk avec priorités et catégories.
- [x] Remplacer Recharts par un histogramme SVG React adaptatif.
- [x] Vérifier la recherche et les statistiques sur ordinateur et mobile (session temporaire : séries à zéro ; échelle non nulle couverte par tests).

## Nouvel accueil éditorial
- [x] Ajouter une sélection d’articles du Parisien et un encart compact ouvert uniquement au clic.
- [x] Conserver la présentation actuelle au défilement et les liens de navigation en haut de l’accueil.
- [x] Respecter les couleurs et les polices existantes en clair et sombre ; vérifier ordinateur, mobile et clavier.

## Scénographie Getty de l’accueil
- [x] Remplacer la liste par quatre cartes visuelles aériennes et des capsules animées.
- [x] Adapter le cartel compact et les interactions tactiles, sans modifier le profil ni la navigation.
- [x] Vérifier les thèmes, le clavier, le défilement et les animations sur ordinateur et mobile.

## Ouverture et survols E1/E2
- [x] Remplacer la vidéo d’ouverture par la révélation CSS des titres, images, capsules et liens existants.
- [x] Estomper les autres cartes au survol ou au focus et renforcer la carte active, sans changer le tactile.
- [x] Contrôler les quatre configurations, la référence visuelle et les textes.

## Ouverture Getty : nom, vague de couvertures, mise en place
- [x] Afficher « Mathys Gautier » au centre, puis la vague des couvertures d’articles entre les mots du titre.
- [x] Disperser la vague et amener les quatre visuels retenus à leur place, sur ordinateur et mobile.
- [x] Contrôler les quatre configurations, la référence visuelle et les textes.

## Vue Scrollytelling : route /recit et sélecteur de vue (E3)
- [x] Extraire les composants partagés (profil, portfolio, carte d’article, dataviz, parcours, contact) sans changer le rendu.
- [x] Créer la route /recit avec ses sept chapitres et ses métadonnées.
- [x] Ajouter ChapterNav (points, fil de progression, barre mobile).
- [x] Ajouter le sélecteur de vue (préférence mg-view, redirection, header, rail, dock).
- [x] Écrire scripts/test-home-chapters.py et passer les contrôles visuels, de texte et les tests.

## Récit : chapitres Ouverture et Profil
- [x] Ouverture : recul des images et remontée du titre à la sortie, respiration des quatre images.
- [x] Profil A : titre mot à mot, filet, croix, portrait et loupe sans texte.
- [x] Profil B : paragraphe épinglé, barres, surlignages synchronisés avec les cercles.
- [x] Profil C : liens et chiffres en cascade, fondu de fin de chapitre.
- [x] Contrôles : scripts/test-recit-profile.py, 20 captures, textes, tests.

## Récit : chapitres À la une et Portfolio
- [x] Requêtes légères du récit (5 articles, 1 projet, 6 jalons triés par année) et format de date partagé.
- [x] À la une : filet entre colonnes, lettrine, images révélées, parallaxe et dérive lente.
- [x] Portfolio : couverture animée, pile de cinq fiches collantes, lien de fin au soulignement en boucle.
- [x] Contrôles : scripts/test-recit-portfolio.py, 20 captures, textes (listes dépliées), tests.

## Récit : chapitres Dataviz, Parcours et Contact
- [x] Dataviz : ton nocturne, points épinglés (grille, nuage, barres), projet révélé, lien de fin.
- [x] Parcours : courbe sans texte, six cartes, carte du milieu d’écran mise en avant, lien de fin.
- [x] Contact : titre caviardé, petites annonces, lien au soulignement en boucle.
- [x] Contrôles : parcours chapitre par chapitre (1280, 959, 390, 390 mouvement réduit), scripts/test-recit-ending.py, 20 captures, textes, tests.

## Miniatures : qualité, poids et ratio d’origine
- [x] Recadrage : format « Original » par défaut, gabarits 1200 px, export sans agrandissement.
- [x] Images : réduction lissée par paliers, WebP adaptatif, fichiers conformes conservés.
- [x] Vidéos : portrait 720×1280, débit relevé et plafonné au poids, décodage image par image, pause hors écran.
- [x] Dimensions enregistrées et rattrapage à l’ouverture des Articles.
- [x] Affichage au ratio d’origine (accueil, cartel, portfolio, à la une) et cache navigateur de 5 minutes.
- [ ] Conserver tels quels les JPEG/PNG conformes : demande d’autoriser ces formats dans les contrôles des médias publics (à décider).

## Récit : six chapitres, cercles légendés, CV en deux blocs, bouton « remonter »
- [x] Retirer « À la une » et le portrait du récit ; écran du titre centré et élargi.
- [x] Cercles : six libellés (exception à la règle de texte), mot central à 65 %, pastilles à 80 %.
- [x] CV : expériences puis formations, un fil par bloc à toutes les largeurs, cartes éclairées par le fil.
- [x] Bouton « remonter » au-dessus du dock et du bandeau de cookies.
- [x] Contrôles : textes, chapitres, profil, portfolio, fin du récit, captures de référence.

## Fluidité sans refonte
- [x] Mémoriser les cartes, hauteurs et styles de Portfolio ; conserver la position sticky dynamique.
- [x] Mettre à jour la barre Portfolio sans re-rendu React et conserver son arrondi et sa transition.
- [x] Mémoriser le chemin et la hauteur du fil Parcours ; alléger la loupe fixe.
- [x] Précharger les polices existantes et différer le bandeau cookies ; alléger uniquement son flou.
- [x] Journal de compilation : build OK ; aucun test ni contrôle visuel exécuté, selon la consigne.
