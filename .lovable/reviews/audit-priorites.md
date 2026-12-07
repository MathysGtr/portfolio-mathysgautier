# Priorités de l’audit : résultats et actions restantes

## Appliqué
- Téléphone facultatif et formulaire validé avant ouverture de la messagerie ; objet requis, limites de longueur et encodage des valeurs.
- Correction de l’extrait GRDF et du lien Le Parisien dans les articles enregistrés ; suppression du paramètre de suivi du lien X.
- Décodage des entités au préremplissage et à l’enregistrement, sans rendu HTML brut.
- Instagram affiché dans une fenêtre isolée après un clic, sans son script dans la page. Graphiques et aperçus de sites activés séparément au clic ; podcasts déjà chargés uniquement sur demande.
- Cache long limité aux ressources versionnées ; aucun cache sur les liens signés, les API ou la rédaction. Les pages ne restent plus servies périmées pendant 24 heures ; le cache de navigation expire après 5 minutes.
- Les articles repliés ne sont rendus qu’à la première ouverture ; liens directs conservés, caractères incorrects dans les liens internes ignorés sans erreur.
- Navigation desktop inactive retirée du parcours clavier. Les variantes desktop/mobile restent présentes pour préserver le comportement et l’apparence existants.
- Dependabot configuré pour les dépendances et les actions GitHub ; activation effective à confirmer sur GitHub.
- Découpage automatique des fichiers de production et arrêt de la publication des fichiers de diagnostic du code. La réduction effective du poids initial doit être mesurée après le prochain déploiement.
- Confidentialité précisée : Lovable Cloud, contenus tiers, statistiques Lovable sur les versions hébergées par Lovable ; localisation et garanties contractuelles non affirmées sans confirmation.
- Écriture du compteur refusée si la limitation centralisée n’est pas disponible, sans empêcher l’affichage des images.

## Vérifié
- Sécurité par ligne activée sur les 12 tables ; seules les données publiées et les catégories publiques sont lisibles anonymement. Les compteurs et les limites ne sont pas lisibles anonymement.
- Les requêtes de lecture des brouillons n’ont retourné aucune ligne. Les essais de modification sans effet sur un identifiant inexistant n’ont modifié aucune donnée ; les règles de modification restent réservées au propriétaire.
- Aucune clé privilégiée littérale trouvée dans les fichiers source inspectés. Cela ne remplace pas l’activation de la détection des secrets ni un audit de tout l’historique Git.
- 15 tests réussis. Pages publiques vérifiées à 1280 et 390 pixels : aucun débordement horizontal ni erreur JavaScript. Contact sans téléphone, ouverture/repli des articles, présence des images, aperçu de site après activation vérifiés.
- Aucun appel Instagram, Datawrapper, GitHub Pages ou podcast observé avant activation des contenus. Le refus des cookies est compatible avec l’activation individuelle d’un aperçu.
- Accès au tableau de bord sans connexion redirigé vers la rédaction. Identifiant de compteur invalide refusé (400), contenu inexistant refusé (404), média inconnu refusé (404).
- Titres et descriptions spécifiques et balises de partage présents sur les pages publiques.
- Aucune vulnérabilité connue dans les 44 dépendances de production lors du dernier contrôle ; compilation automatique réussie.
- HSTS, protection contre les cadres, CSP, règles de permissions et protection des images présents sur le site Cloudflare.
- Pas de script Cloudflare Analytics ni Rocket Loader détecté dans le HTML de production inspecté. HTTP/3 annoncé dans les en-têtes.

## À faire dans vos comptes : accès externes requis
1. **Cloudflare — TLS minimum 1.2** : le test réel accepte actuellement TLS 1.0 et TLS 1.1, ainsi que 1.2 et 1.3. À régler dans SSL/TLS → Certificats périphériques. Ne pas considérer les anciens résultats comme preuve de la configuration actuelle.
2. **Anti-usurpation du domaine** : aucun SPF, DMARC ou MX trouvé lors des requêtes DNS ; si aucune adresse du domaine n’envoie ni ne reçoit de mail, ajouter TXT `@` = `v=spf1 -all`, TXT `_dmarc` = `v=DMARC1; p=reject`, MX `@` priorité `0`, cible `.` (MX nul). Confirmer auparavant qu’aucun service de messagerie n’utilise ce domaine.
3. **DNSSEC** : aucun enregistrement DS trouvé ; activer DNSSEC sur Cloudflare puis ajouter le DS fourni chez le registrar. Impossible depuis le code du site.
4. **Comptes** : vérifier 2FA/passkeys sur Cloudflare, registrar, GitHub et Lovable ; verrouiller le transfert du domaine. Ces réglages personnels ne sont pas accessibles depuis ce projet.
5. **GitHub** : activer secret scanning et sa protection à l’envoi selon les options offertes au dépôt ; vérifier Dependabot après synchronisation.
6. **Cloudflare** : confirmer HTTP/3, compression Brotli et Rocket Loader désactivé ; la compression réelle dépend aussi du contenu servi et ne peut pas être imposée par le code React.
7. **Hébergement** : confirmer la région réelle et les garanties contractuelles avec les prestataires avant toute affirmation juridique. Faire valider les mentions RGPD.
8. **Déploiement** : les modifications du code nécessitent un nouveau déploiement Cloudflare. Mesurer ensuite les fichiers initiaux : la version de production inspectée chargeait environ 1,48 Mo décompressés de références directes JS/CSS, dont outils de graphique et éditeur.

## Limite restante explicitement conservée
L’analyse approfondie signale qu’un lien de média délivré avant dépublication peut rester utilisable jusqu’à **2 minutes**. Il n’est pas mis en cache par la route, et les nouveaux liens sont refusés une fois le contenu dépublié. Le remplacer par un transit intégral des vidéos est un changement important qui nécessite des tests de lecture, de téléchargement partiel et de charge ; aucun changement risquant de faire disparaître à nouveau les images n’a été appliqué. Une copie déjà téléchargée ne peut pas être révoquée.

Le contact ouvre une application de messagerie : le test vérifie le message préparé et la confirmation du site, pas l’envoi effectif d’un e-mail. Les opérations d’édition connectée et les réglages des comptes externes ne sont pas certifiés par les tests publics.