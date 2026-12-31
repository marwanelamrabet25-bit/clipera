import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { LegalSection, LegalValue } from "@/components/ui/legal";
import { KeepWords } from "@/components/ui/typo";
import { legal } from "@/config/legal";
import { brand, contact } from "@/config/site";
import { GOOGLE_TAG_ID } from "@/config/tracking";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Politique de confidentialité",
  description:
    "Comment WEBPRO AGENCY traite les données de son formulaire de contact : finalités, durée de conservation, destinataires et droits RGPD.",
  path: "/politique-confidentialite",
  defaultImage: true,
});

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[
          {
            name: "Politique de confidentialité",
            path: "/politique-confidentialite",
          },
        ]}
        compactTitle
        title={[{ text: "Politique", br: "sm:hidden" }, "de confidentialité"]}
        lead={
          <p>
            Ce site collecte le minimum de données : ce que vous choisissez de nous transmettre pour être recontacté, des
            statistiques de visite anonymes et, seulement si vous l’acceptez, une mesure par cookies.
          </p>
        }
        className="!pb-12 md:!pb-16"
      />
      <div className="shell pb-20 md:pb-32">
        <LegalSection id="pc-responsable" title="Responsable du traitement">
          <ul className="space-y-1.5">
            <li>
              <strong>
                <LegalValue value={legal.publisherName} label="nom de l’exploitant" />
              </strong>
            </li>
            <li>
              Nom commercial : <strong><KeepWords text={brand.name} /></strong>
            </li>
            <li>
              Adresse : <LegalValue value={legal.registeredAddress} label="adresse" />
            </li>
            <li>
              Contact : <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
          </ul>
        </LegalSection>
        <LegalSection id="pc-donnees" title="Données collectées">
          <p>Les informations que vous saisissez dans nos formulaires :</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              formulaire de contact : prénom, nom, entreprise (facultatif), adresse email, téléphone (facultatif), prestation
              souhaitée, budget envisagé (facultatif) et message ;
            </li>
            <li>
              demande de maquette gratuite : nom, entreprise, adresse email, téléphone (facultatif), secteur d’activité,
              description de l’entreprise, adresse du site existant (facultatif) et informations complémentaires
              (facultatif).
            </li>
          </ul>
          <p>
            <strong>Statistiques de visite</strong> : le site utilise Vercel Web Analytics pour compter les visites de façon
            anonyme. Sont enregistrés la page consultée, le site d’où vous venez, le pays, le type d’appareil, le
            système et le navigateur. Aucun cookie n’est déposé : un visiteur est reconnu par une empreinte calculée à
            partir de la requête, valable une seule journée puis effacée, ce qui empêche de le suivre d’un jour à
            l’autre ou d’un site à l’autre.
          </p>
          <p>
            <strong>Mesure par cookies, avec votre accord</strong> : si vous cliquez sur « Tout accepter », Google Analytics
            enregistre les pages vues, votre provenance (par exemple une de nos annonces Google), votre zone géographique
            approximative, votre type d’appareil, le fait qu’une demande a été envoyée et les clics sur notre numéro de
            téléphone. Ce que vous écrivez dans les formulaires ne lui est jamais transmis.
          </p>
          <p>
            Si vous refusez, ou tant que vous n’avez pas choisi, aucune donnée n’est envoyée à Google Analytics et aucun de ces
            cookies n’est déposé.
          </p>
        </LegalSection>
        <LegalSection id="pc-finalite" title="Finalité et base légale">
          <p>
            Les données servent exclusivement à <strong>répondre à votre demande</strong>, à{" "}
            <strong>préparer la maquette demandée</strong> et, le cas échéant, à{" "}
            <strong>établir une proposition commerciale</strong>. Le traitement repose sur votre consentement, recueilli dans le
            formulaire, et sur les mesures précontractuelles prises à votre demande (article 6.1 a et b du RGPD).
          </p>
          <p>Elles ne sont ni vendues, ni cédées, ni utilisées à des fins de prospection sans votre accord.</p>
          <p>
            Si l’accusé de réception automatique est activé, un email de confirmation vous est envoyé à l’adresse
            saisie, sans autre usage.
          </p>
          <p>
            Les statistiques de visite servent uniquement à savoir combien de personnes consultent le site et quelles pages
            les intéressent. Elles reposent sur l’intérêt légitime de <KeepWords text={brand.name} /> à mesurer la fréquentation de son site
            (article 6.1 f du RGPD).
          </p>
          <p>
            La mesure par cookies sert à savoir quelles pages et quelles publicités Google amènent des demandes. Elle repose
            uniquement sur votre consentement (article 6.1 a du RGPD). Elle n’est pas utilisée pour vous montrer des publicités
            personnalisées.
          </p>
        </LegalSection>
        <LegalSection id="pc-destinataires" title="Destinataires et prestataires">
          <p>
            Les demandes sont transmises par email à <KeepWords text={brand.name} /> uniquement ({contact.email}). Seuls les prestataires techniques
            indispensables y ont accès, dans la stricte limite de leur mission :
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Vercel Inc.</strong> (États-Unis) : hébergement du site et statistiques de visite (Vercel Web Analytics) ;
            </li>
            <li>
              <strong>Resend</strong> (États-Unis) : acheminement des emails envoyés depuis les formulaires ;
            </li>
            <li>
              <strong>Google</strong> (messagerie Gmail de l’agence) : réception des demandes ;
            </li>
            <li>
              <strong>Google Ireland Limited</strong> (Irlande) : Google Analytics et mesure des annonces Google Ads, seulement si
              vous avez accepté les cookies de mesure.
            </li>
          </ul>
          <p>
            Ces prestataires peuvent traiter des données hors de l’Union européenne. Garanties applicables :{" "}
            <LegalValue
              value={null}
              label="garanties de transfert (clauses contractuelles types, cadre UE–États-Unis…) à vérifier pour chaque prestataire"
            />
          </p>
          <p>Aucune donnée n’est vendue, cédée ou transmise à d’autres tiers.</p>
        </LegalSection>
        <LegalSection id="pc-duree" title={"Durée de\u00a0conservation"}>
          <p>
            Les demandes sont conservées le temps nécessaire au traitement de votre demande puis, si aucune relation commerciale
            ne s’ensuit, au maximum{" "}
            <LegalValue
              value={null}
              label="durée retenue (la CNIL recommande 3 ans après le dernier contact pour les données de prospects)"
            />
            .
          </p>
          <p>
            Les statistiques de visite ne sont conservées que sous forme agrégée (nombre de visites, pages, provenance)
            dans le tableau de bord de Vercel. L’empreinte qui permet de compter un visiteur est effacée au bout de
            24 heures.
          </p>
          <p>
            Les cookies de mesure sont conservés 13 mois au maximum après votre dernière visite. Les données détaillées de
            Google Analytics sont effacées après 2 à 14 mois, selon le réglage du compte.
          </p>
        </LegalSection>
        <LegalSection id="pc-droits" title="Vos droits">
          <p>
            Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et
            de portabilité de vos données, ainsi que du droit de retirer votre consentement à tout moment. Pour les exercer,
            écrivez à <a href={`mailto:${contact.email}`}>{contact.email}</a>.
          </p>
          <p>
            Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL (
            <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">
              www.cnil.fr
            </a>
            ).
          </p>
        </LegalSection>
        <LegalSection id="pc-cookies" title="Cookies et mémoire du navigateur">
          <p>
            À votre première visite, un bandeau vous laisse accepter ou refuser les cookies de mesure. Refuser ne change rien au
            fonctionnement du site. Votre choix est gardé 6 mois dans votre navigateur, puis redemandé.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>_ga</strong>
              {GOOGLE_TAG_ID && (
                <>
                  {" "}
                  et <strong>{GOOGLE_TAG_ID.replace("G-", "_ga_")}</strong>
                </>
              )}{" "}
              (Google Analytics) : reconnaître une visite et compter les pages vues, 13 mois au maximum ;
            </li>
            <li>
              cookies commençant par <strong>_gcl</strong> (Google Ads) : savoir si une demande vient d’une de nos annonces,
              environ 3 mois.
            </li>
          </ul>
          <p>
            Pour changer d’avis : lien « Gérer les cookies », en bas de chaque page. Un refus arrête la mesure de la suite de votre visite et
            efface ces cookies.
          </p>
          <p>
            Les statistiques de visite de Vercel Web Analytics fonctionnent sans cookie et ne sont pas concernées par ce choix.
          </p>
          <p>
            <strong>Aperçus personnalisés</strong> : si vous indiquez votre activité, le nom de votre entreprise ou votre commune
            pour composer un plan de page, ces informations restent dans l’onglet de votre navigateur (stockage de session).
            Elles ne nous sont pas transmises et s’effacent quand vous fermez l’onglet. Elles préremplissent simplement
            la demande de maquette, que vous relisez et choisissez d’envoyer ou non.
          </p>
        </LegalSection>
        <LegalSection id="pc-maj" title="Mise à jour">
          <p>
            Dernière mise à jour : <LegalValue value={legal.lastUpdated} label="date" />
          </p>
        </LegalSection>
      </div>
    </>
  );
}
