import type { SectionTexte } from "@/components/site/texte";
import { PageTexte } from "@/components/site/texte";
import { HEBERGEURS, SOCIETE, societeComplete } from "@/content/societe";
import { metadonnees } from "@/lib/seo";
export const metadata = metadonnees({ titre: "Mentions légales | PILOT IMMO", description: "Éditeur, hébergeurs et propriété des contenus du site PILOT IMMO.", chemin: "/mentions-legales", index: societeComplete() });
const editeur = ([["Éditeur", SOCIETE.editeur], ["Forme juridique", SOCIETE.forme], ["Adresse", SOCIETE.adresse], ["Immatriculation", SOCIETE.immatriculation], ["TVA intracommunautaire", SOCIETE.tvaIntracommunautaire], ["Directeur ou directrice de la publication", SOCIETE.directeurPublication], ["Email", SOCIETE.contactEmail], ["Téléphone", SOCIETE.contactTelephone]] as const).filter(([, v]) => v);
const sections: SectionTexte[] = [
  { id: "editeur", titre: "Éditeur du site", corps: <>
    {!societeComplete() && <p>L’identité complète de l’éditeur sera publiée ici avant l’ouverture des inscriptions.</p>}
    {!!editeur.length && <ul>{editeur.map(([k, v]) => <li key={k}><strong>{k} :</strong> {v}</li>)}</ul>}
  </> },
  { id: "hebergement", titre: "Hébergement", corps: <ul>{HEBERGEURS.map((h) => <li key={h.nom}><strong>{h.nom}</strong>, {h.adresse}. {h.role}. <a href={h.contact} rel="noopener noreferrer" target="_blank">Contacter {h.nom.split(" ")[0]}</a>.</li>)}</ul> },
  { id: "contenus", titre: "Textes, captures et photos", corps: <>
    <p>Les textes, l’interface et le logo de PILOT IMMO appartiennent à l’éditeur du site. Ils ne peuvent pas être repris sans son accord.</p>
    <p>Les captures montrent le vrai logiciel, rempli avec une agence fictive : les personnes, les adresses, les numéros et les montants sont inventés. Les photos de logements viennent de <a href="https://www.pexels.com/fr-fr/license/" rel="noopener noreferrer" target="_blank">Pexels</a> et sont utilisées selon sa licence.</p>
  </> },
  ...(SOCIETE.contactEmail ? [{ id: "signaler", titre: "Signaler une erreur", corps: <p>Une information fausse, un contenu qui vous concerne, un problème de sécurité ? Écrivez à <a href={`mailto:${SOCIETE.contactEmail}`}>{SOCIETE.contactEmail}</a>.</p> }] : []),
];
export default function Page() { return <PageTexte titre="Mentions légales" sections={sections} />; }
