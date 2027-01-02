import { createFileRoute, Link } from "@tanstack/react-router";

import { CookiePreferencesButton } from "@/components/CookieBanner";

export const Route = createFileRoute("/confidentialite")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Politique de confidentialité — Mathys Gautier" },
      {
        name: "description",
        content:
          "Données personnelles, stockages nécessaires, mesure d’audience avec consentement, contenus tiers et droits RGPD sur le site de Mathys Gautier.",
      },
      { property: "og:title", content: "Politique de confidentialité — Mathys Gautier" },
      {
        property: "og:description",
        content:
          "Données personnelles, stockages nécessaires, mesure d’audience avec consentement, contenus tiers et droits RGPD sur le site de Mathys Gautier.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: Confidentialite,
});

function Confidentialite() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="eyebrow">RGPD</p>
      <h1 className="mt-12 font-serif text-5xl">Politique de confidentialité</h1>
      <p className="mb-20 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Ce site est conçu pour fonctionner avec le minimum de données personnelles : aucun compte, aucune publicité et
        aucun traceur publicitaire installé par le site. L’espace rédaction est réservé à son administrateur.
      </p>

      <div className="space-y-10 text-sm leading-relaxed">
        <section>
          <h2 className="font-serif text-2xl">Responsable du traitement</h2>
          <p className="mt-3 text-muted-foreground">
            Mathys Gautier — <a href="mailto:mathys.gautier@sciencespo.fr">mathys.gautier@sciencespo.fr</a>. Voir
            également les <Link to="/mentions-legales">mentions légales</Link>.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Stockages strictement nécessaires</h2>
          <p className="mt-3 text-muted-foreground">
            Conservés dans votre navigateur (aucun envoi à un serveur), sans consentement requis car indispensables au
            service demandé :
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>préférence de thème clair/sombre ;</li>
            <li>mémorisation de votre choix de consentement (13 mois) ;</li>
            <li>cache de navigation des contenus déjà consultés, pour accélérer l’affichage.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Mesure d’audience (soumise à consentement)</h2>
          <p className="mt-3 text-muted-foreground">
            Si vous l’acceptez, un simple compteur interne enregistre le fait qu’un contenu a été consulté (type et
            identifiant du contenu, date). Aucune adresse IP, aucun identifiant de visiteur, aucun profil n’est
            enregistré, et les données ne sont jamais transmises à un tiers. Base légale : votre consentement, révocable
            à tout moment.
          </p>
          <div className="mt-4">
            <CookiePreferencesButton className="rounded-full border border-foreground px-5 py-2 text-sm transition-colors hover:bg-foreground hover:text-paper" />
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Contenus tiers intégrés</h2>
          <p className="mt-3 text-muted-foreground">
            Certaines pages intègrent des contenus hébergés par Instagram (Meta), Datawrapper ou des plateformes de
            podcast. Leur affichage peut entraîner des dépôts de cookies par ces services, régis par leurs propres
            politiques. Les aperçus Instagram, Datawrapper et des sites externes ne se connectent à ces services
            qu’après un clic sur « Afficher le contenu ». Le lecteur de podcast se charge uniquement lorsqu’un épisode
            est demandé.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Formulaire de contact</h2>
          <p className="mt-3 text-muted-foreground">
            Le formulaire enregistre dans la base de données du site (Lovable Cloud) les informations que vous saisissez
            : nom, e-mail ou téléphone, rédaction, échéance, objet et message. Elles servent uniquement à vous répondre,
            sur la base de l’intérêt légitime et ne sont accessibles qu’à Mathys Gautier. Les messages de plus de 12
            mois sont supprimés lors de l’ouverture de la Rédaction, et non par une tâche quotidienne. Ils peuvent
            donc être conservés plus longtemps si cet espace n’est pas ouvert, ou supprimés plus tôt sur simple demande. Pour limiter le spam, une empreinte irréversible de votre adresse IP
            est conservée au maximum une heure.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Hébergement et transferts hors UE</h2>
          <p className="mt-3 text-muted-foreground">
            Le site est distribué par Cloudflare, Inc. (États-Unis) via son réseau mondial ;
            l’authentification de l’espace rédaction est gérée par Lovable Cloud. La base de données
            est gérée par Lovable Cloud ; sa région technique est Zurich (Suisse), en Europe mais hors
            Union européenne. Les fichiers médias sont également gérés par Lovable Cloud ; leur
            localisation précise n’a pas été vérifiée séparément. Cette région ne garantit pas que
            tous les traitements et transferts restent dans l’Union européenne.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Hébergement Lovable</h2>
          <p className="mt-3 text-muted-foreground">
            Sur une version hébergée par Lovable, l’hébergeur dépose un cookie strictement nécessaire pour que les pages
            chargées proviennent de la même version du site. Il ne contient aucune information sur vous et expire sous 7
            jours.
          </p>
          <p className="mt-3 text-muted-foreground">
            Si le site est publié sur Lovable avec sa mesure d’audience activée, Lovable collecte pour nous les pages
            visitées, la provenance, le pays, le navigateur, le système, le type d’appareil, le temps de visite, la
            vitesse des pages, les erreurs et les clics. Cette mesure ne dépose aucun cookie, ne stocke rien sur votre
            appareil, ne conserve pas votre adresse IP et ne permet pas de vous identifier. Les données détaillées sont
            conservées 90 jours et les résumés quotidiens un an. Les visites, durées, vitesses et erreurs sont comptées
            quel que soit votre choix sur notre bandeau ; les clics sont enregistrés sauf si votre navigateur transmet
            un signal Global Privacy Control. Le bandeau actuel ne transmet son choix qu’au compteur interne. La version
            distribuée directement par Cloudflare n’ajoute pas cette mesure Lovable. Consultez la{" "}
            <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">
              politique de confidentialité de Lovable
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Vos droits</h2>
          <p className="mt-3 text-muted-foreground">
            Vous disposez des droits d’accès, de rectification, d’effacement, de limitation, d’opposition et de
            portabilité. Compte tenu de l’absence d’identifiant de visiteur, les données de mesure d’audience ne
            permettent pas de vous identifier. Pour toute demande :{" "}
            <a href="mailto:mathys.gautier@sciencespo.fr">mathys.gautier@sciencespo.fr</a>. Vous pouvez également saisir
            la CNIL (
            <a href="https://www.cnil.fr" target="_blank" rel="noreferrer noopener">
              cnil.fr
            </a>
            ).
          </p>
        </section>
      </div>
    </div>
  );
}
