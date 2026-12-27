import Link from "next/link";
import { Fragment } from "@/components/site/cadre";
import { Capture } from "@/components/site/capture";
import { Tableau } from "@/components/site/texte";
import type { Article } from "./types";
export const mandats: Article = {
  slug: "suivre-ses-mandats-immobiliers", theme: "Mandats", publie: "2026-12-27", minutes: 6,
  titre: "Suivre ses mandats : le numéro, l’échéance et la dénonciation",
  seo: "Gestion des mandats immobiliers : numéro, échéance, préavis",
  description: "Registre, date de fin, préavis de quinze jours, compte rendu au vendeur : ce qu’il faut noter pour chaque mandat immobilier, et quand le regarder.",
  intro: <p>Un mandat mal suivi coûte de deux façons. Il y a la commission qu’on ne peut plus défendre parce qu’un numéro manque. Et il y a le vendeur qui part chez un confrère parce que personne n’a vu la date arriver. Voici ce qu’il faut noter pour chaque mandat, et quand le regarder.</p>,
  sections: [
    { id: "numero", titre: "Le numéro, avant tout le reste", corps: <>
      <p>Chaque mandat s’inscrit dans un registre, dans l’ordre chronologique. Ce registre est unique : les mandats de vente et les mandats de recherche s’y suivent, sans cahier séparé. Il se tient sur papier, coté et relié, ou sous forme électronique. Le registre et les mandats se conservent dix ans.</p>
      <p>Le numéro d’inscription doit aussi figurer sur l’exemplaire que garde votre client. La Cour de cassation a déjà jugé un mandat nul parce que ce numéro manquait. Et sans mandat valable, il n’y a pas de commission.</p>
      <p><strong>En pratique :</strong> attribuez le numéro au moment de la signature, pas le soir ni le lundi suivant. Reportez-le sur les deux exemplaires avant d’en remettre un.</p>
    </> },
    { id: "duree", titre: "Une durée écrite, et une fin", corps: <>
      <p>Un mandat doit être limité dans le temps. La jurisprudence a écarté les clauses qui le reconduisent sans fin : si une reconduction est prévue, elle doit rester bornée.</p>
      <p>Notez donc deux dates dès la signature : le jour où le mandat prend effet, et celui où il s’arrête pour de bon, reconduction comprise.</p>
    </> },
    { id: "denonciation", titre: "Le cap des trois mois", corps: <>
      <p>Quand un mandat contient une clause d’exclusivité, chacune des parties peut le dénoncer une fois passés trois mois après la signature. Il faut prévenir au moins quinze jours à l’avance, par lettre recommandée avec accusé de réception. Cette possibilité doit être écrite en caractères très apparents dans le mandat. Quelques opérations suivent d’autres règles, comme la vente d’un immeuble par lots.</p>
      <p>Voici ce que cela donne pour un mandat exclusif de six mois :</p>
      <Tableau entetes={["Repère", "Date", "Ce que vous en faites"]} lignes={[
        ["Signature", "5 novembre 2026", "Numéro attribué, exemplaire remis au vendeur"],
        ["Point d’étape", "Début janvier 2027", "Appel au vendeur : visites, réactions, suite à donner"],
        ["Dénonciation possible", "À partir du 5 février 2027", "Préavis de quinze jours, en recommandé"],
        ["Échéance", "5 mai 2027", "Renouvellement discuté avant, pas après"],
      ]} />
      <p>La date la plus utile de ce tableau n’est pas le 5 février. C’est le début du mois de janvier. Si votre premier vrai point avec le vendeur a lieu le jour où il peut partir, la conversation est déjà mal engagée.</p>
    </> },
    { id: "compte-rendu", titre: "Ce que vous avez promis au vendeur", corps: <>
      <p>Un mandat exclusif précise les actions que vous vous engagez à réaliser, ainsi que la façon et le rythme auxquels vous en rendez compte. C’est une obligation, pas une formule de politesse.</p>
      <p>Relisez vos mandats en cours avec une question : qu’ai-je écrit, et l’ai-je fait ? Si le mandat annonce un point toutes les deux semaines, ce point mérite une date dans l’agenda, comme une visite. Un <Link href="/blog/compte-rendu-de-visite-immobiliere">compte rendu de visite précis</Link> vous donnera de quoi le remplir.</p>
    </> },
    { id: "tableau", titre: "Le suivi à tenir, avec ou sans logiciel", corps: <>
      <p>Un tableau suffit pour commencer. Une ligne par mandat, et ces neuf colonnes :</p>
      <ul>
        <li>le numéro d’inscription ;</li><li>le bien et son adresse ;</li><li>le mandant et son téléphone ;</li><li>le type de mandat ;</li><li>la date de signature ;</li><li>la date à partir de laquelle il peut être dénoncé ;</li><li>l’échéance ;</li><li>le dernier échange avec le vendeur ;</li><li>la prochaine action, avec sa date.</li>
      </ul>
      <p>Les deux dernières sont celles qu’on oublie de remplir. Ce sont aussi celles qui font garder un mandat.</p>
    </> },
    { id: "rituel", titre: "Un rendez-vous par semaine avec vos mandats", corps: <>
      <p>Toujours le même jour, toujours dans le même ordre :</p>
      <ol>
        <li><strong>Triez par échéance.</strong> Chaque mandat qui se termine dans les trente jours reçoit une date d’appel.</li>
        <li><strong>Regardez les exclusivités de plus de deux mois.</strong> Le point avec le vendeur est-il prévu ?</li>
        <li><strong>Repérez les vendeurs sans nouvelles depuis deux semaines.</strong> Même sans visite, un appel vaut mieux qu’un silence.</li>
        <li><strong>Notez la suite.</strong> Un mandat sans prochaine action est un mandat que vous ne suivez plus.</li>
      </ol>
    </> },
    { id: "pilot-immo", titre: "Dans PILOT IMMO", corps: <>
      <p>Le numéro est attribué quand vous inscrivez le mandat, à la suite du précédent. Le numéro, les parties, le bien et la date de signature ne changent plus ensuite. Les dates de dénonciation et d’échéance se calculent à partir de la signature, et une alerte apparaît trente jours avant la fin.</p>
      <figure><Fragment className="shadow-none"><Capture nom="mandat" mobile="mandat-m" alt="Conditions d’un mandat exclusif : prix, honoraires, signature, échéance et date de dénonciation possible." sizes="(min-width: 1024px) 672px, calc(100vw - 2.5rem)" /></Fragment><figcaption>Un mandat dans PILOT IMMO. Le bien et les montants sont fictifs.</figcaption></figure>
      <p>Ce suivi vous aide à ne rien oublier. Il ne vous dispense pas de vérifier, avec votre conseil ou votre organisation professionnelle, que votre registre répond à vos obligations.</p>
    </> },
  ],
  reserve: "Repères vérifiés en décembre 2026 à partir de ces sources. Cet article donne des règles générales et ne remplace pas un conseil juridique. Les textes officiels se lisent dans leur version en vigueur sur Légifrance.",
  sources: [
    { titre: "Légifrance, décret n° 72-678 du 20 juillet 1972, articles 72 et 78", href: "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000855024/" },
    { titre: "Légifrance, loi n° 70-9 du 2 janvier 1970, articles 6 et 7", href: "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000512228/" },
    { titre: "Cour de cassation, 16 octobre 2001, n° 99-16.920 : numéro absent de l’exemplaire du mandant", href: "https://www.labase-lextenso.fr/jp-commente/cc/2001-10/99-16-920-CC-16102001-99_16920" },
    { titre: "Cour de cassation, 10 décembre 2014, n° 13-24.352 : un registre unique", href: "https://www.dalloz-actualite.fr/document/civ-1re-10-dec-2014-f-pb-n-13-24352" },
    { titre: "WebLex, registre des mandats immobiliers", href: "https://www.weblex.fr/fiches-conseils/registre-mandats-immobiliers" },
    { titre: "ANIL, durée du mandat de l’agent immobilier", href: "https://www.anil.org/documentation-experte/analyses-juridiques-jurisprudence/jurisprudence/jurisprudence-2002/agent-immobilier-/-duree-du-mandat/" },
    { titre: "Institut national de la consommation, le mandat exclusif", href: "https://www.inc-conso.fr/content/vente-immobiliere-tout-savoir-sur-le-mandat-exclusif" },
  ],
};
