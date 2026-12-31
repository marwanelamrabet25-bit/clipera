import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/ui/page-hero";
import { LegalSection, LegalValue } from "@/components/ui/legal";
import { KeepWords } from "@/components/ui/typo";
import { legal, legalIsComplete } from "@/config/legal";
import { brand, contact, SITE_URL } from "@/config/site";
import { demos } from "@/content/demos";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Mentions légales",
  description:
    "Mentions légales du site de WEBPRO AGENCY : éditeur, directeur de la publication, hébergeur et propriété intellectuelle.",
  path: "/mentions-legales",
  defaultImage: true,
});

/** « Chaudeau, Maison Éléane et Atelier Noir » */
const demoNames = new Intl.ListFormat("fr").format(Object.values(demos).map((d) => d.nom));

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Mentions légales", path: "/mentions-legales" }]}
        compactTitle
        title={["Mentions légales"]}
        className="!pb-12 md:!pb-16"
      />
      <div className="shell pb-20 md:pb-32">
        {!legalIsComplete() && (
          <p role="note" className="mb-12 measure-70 bg-night p-6 text-mist">
            Certaines informations (statut juridique, immatriculation, adresse) sont en cours de mise à jour. Elles seront
            publiées ici dès qu’elles seront disponibles. En attendant, écrivez-nous à{" "}
            <a href={`mailto:${contact.email}`} className="link-inline">
              {contact.email}
            </a>
            .
          </p>
        )}
        <LegalSection id="ml-editeur" title="Éditeur du site">
          <ul className="space-y-1.5">
            <li>
              Site : <strong>{SITE_URL.replace(/^https?:\/\//, "")}</strong>
            </li>
            <li>
              Éditeur :{" "}
              <strong>
                <LegalValue value={legal.publisherName} label="nom de l’exploitant ou dénomination sociale" />
              </strong>
            </li>
            <li>
              Nom commercial : <strong><KeepWords text={brand.name} /></strong>
            </li>
            <li>
              Forme juridique : <LegalValue value={legal.legalForm} label="statut juridique" />
            </li>
            <li>
              SIREN : <LegalValue value={legal.siren} label="numéro SIREN" />
            </li>
            <li>
              SIRET : <LegalValue value={legal.siret} label="numéro SIRET" />
            </li>
            <li>
              Immatriculation : <LegalValue value={legal.registration} label="RCS / RNE" />
            </li>
            <li>
              TVA : <LegalValue value={legal.vatNumber} label="n° de TVA intracommunautaire ou mention d’exonération" />
            </li>
            <li>
              Adresse : <LegalValue value={legal.registeredAddress} label="adresse du siège ou de domiciliation" />
            </li>
            <li>
              Email : <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
            <li>
              Téléphone : <a href={`tel:${contact.phoneE164}`}>{contact.phoneDisplay}</a>
            </li>
          </ul>
        </LegalSection>
        <LegalSection id="ml-direction" title={"Directeur de\u00a0la\u00a0publication"}>
          <p>
            <LegalValue value={legal.publicationDirector} label="nom du directeur ou de la directrice de la publication" />
          </p>
        </LegalSection>
        <LegalSection id="ml-hebergeur" title="Hébergeur">
          <ul className="space-y-1.5">
            <li>
              <LegalValue value={legal.host.name} label="nom de l’hébergeur" />
            </li>
            <li>
              <LegalValue value={legal.host.address} label="adresse de l’hébergeur" />
            </li>
            <li>
              <LegalValue value={legal.host.phone} label="téléphone de l’hébergeur" />
            </li>
          </ul>
        </LegalSection>
        <LegalSection id="ml-pi" title="Propriété intellectuelle">
          <p>
            L’ensemble des contenus de ce site (textes, logo, identité visuelle, mises en page, visuels) est la propriété de{" "}
            <KeepWords text={brand.name} />, sauf mention contraire. Toute reproduction ou réutilisation sans autorisation écrite préalable est
            interdite.
          </p>
          <p>
            Les plans de sites, de publications et de vidéos présentés sur ce site sont des illustrations schématiques
            réalisées par <KeepWords text={brand.name} /> : ils ne représentent ni des clients ni des réalisations.
          </p>
          <p>
            Les sites {demoNames} sont des maquettes de démonstration conçues par <KeepWords text={brand.name} />. Ces
            entreprises sont fictives : leurs noms, coordonnées, prix et contenus sont inventés.
          </p>
        </LegalSection>
        <LegalSection id="ml-credits" title="Crédits">
          <ul className="space-y-1.5">
            <li>Conception et réalisation : <KeepWords text={brand.name} />.</li>
            <li>
              Carte du Doubs : contours et communes issus des données IGN / INSEE (Licence Ouverte Etalab), via le projet open
              source france-geojson.
            </li>
            <li>
              Captures des sites de démonstration : photographies de la banque d’images Pexels, utilisées selon sa licence. Le
              détail figure sur chacun des trois sites.
            </li>
            <li>Police de caractères : Manrope, sous licence SIL Open Font License 1.1.</li>
            <li>Icônes : Lucide (licence ISC).</li>
          </ul>
        </LegalSection>
        <LegalSection id="ml-donnees" title="Données personnelles et cookies">
          <p>
            Le traitement des données transmises via le formulaire de contact est décrit dans la{" "}
            <Link href="/politique-confidentialite">politique de confidentialité</Link>. Des cookies de
            mesure (Google Analytics) ne sont déposés qu’avec votre accord ; le lien «&nbsp;Gérer les cookies&nbsp;», en bas de
            chaque page, permet de changer d’avis à tout moment.
          </p>
        </LegalSection>
        <LegalSection id="ml-maj" title="Mise à jour">
          <p>
            Dernière mise à jour : <LegalValue value={legal.lastUpdated} label="date" />
          </p>
        </LegalSection>
      </div>
    </>
  );
}
