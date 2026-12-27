import { Fragment } from "@/components/site/cadre";
import { Capture } from "@/components/site/capture";
import { Tableau } from "@/components/site/texte";
import type { Article } from "./types";
export const visite: Article = {
  slug: "compte-rendu-de-visite-immobiliere", theme: "Visites", publie: "2026-12-27", minutes: 5,
  titre: "Compte rendu de visite : quoi noter en sortant, quoi dire au vendeur",
  seo: "Compte rendu de visite immobilière : quoi noter, quoi dire",
  description: "Six points à noter juste après une visite immobilière, un exemple rempli, et une façon d’en parler au vendeur avec des faits.",
  intro: <p>« Ils ont bien aimé, ils réfléchissent. » Le vendeur connaît cette phrase par cœur. Elle ne lui apprend rien. Et le jour où il faut parler du prix, elle ne vous aide pas non plus. Un compte rendu utile tient en six lignes, à condition de l’écrire tout de suite.</p>,
  sections: [
    { id: "quand", titre: "Avant de démarrer la voiture", corps: <>
      <p>Après trois visites dans l’après-midi, les remarques se mélangent. Qui a trouvé la cuisine sombre ? Qui a demandé le montant de la taxe foncière ? Le soir, il reste une impression. Elle ne suffit ni pour relancer un acquéreur, ni pour renseigner un vendeur.</p>
      <p>Le bon moment est sur le trottoir, une fois les visiteurs partis. Pas de rédaction : des mots, dans le même ordre à chaque fois.</p>
    </> },
    { id: "six-points", titre: "Les six points à noter", corps: <ol>
      <li><strong>L’intérêt.</strong> Un seul mot : fort, moyen, faible ou aucun. Vous pourrez comparer les visites entre elles.</li>
      <li><strong>Ce qui a plu.</strong> Le jardin, la lumière, le calme. C’est ce que vous reprendrez dans votre relance.</li>
      <li><strong>Ce qui a freiné.</strong> Avec les mots des visiteurs, pas avec votre interprétation.</li>
      <li><strong>La question restée ouverte.</strong> Toiture, charges, travaux votés : celle à laquelle vous devez une réponse.</li>
      <li><strong>Ce qui a été dit du prix.</strong> « Rien », c’est aussi une information.</li>
      <li><strong>La suite.</strong> Contre-visite, réponse à donner, relance. Avec une date, sinon elle n’arrivera pas.</li>
    </ol> },
    { id: "exemple", titre: "Un exemple rempli", corps: <>
      <figure><Fragment className="shadow-none"><Capture nom="visite" mobile="visite-m" alt="Compte rendu : intérêt fort, jardin, garage et calme appréciés, cuisine à refaire, question sur le toit, contre-visite à fixer." sizes="(min-width: 1024px) 672px, calc(100vw - 2.5rem)" /></Fragment><figcaption>Un compte rendu dans PILOT IMMO. Les personnes et l’adresse sont fictives.</figcaption></figure>
      <p>Rien de littéraire. Mais trois semaines plus tard, n’importe qui dans l’agence peut reprendre le dossier : l’acquéreur aime le jardin et le calme, il referait la cuisine, il attend une réponse sur le toit, et la contre-visite est à fixer.</p>
    </> },
    { id: "factuel", titre: "N’écrire que ce que vous pourriez leur lire", corps: <>
      <p>Une personne dont vous enregistrez les coordonnées peut demander à lire ce que vous avez noté sur elle. La CNIL le rappelle pour les zones de commentaires : les propos doivent rester objectifs, pertinents et sans excès. C’est aussi une bonne règle de travail.</p>
      <Tableau entetes={["Au lieu de", "Notez plutôt"]} lignes={[
        ["« Couple compliqué »", "Souhaitent décider à deux. Deuxième visite demandée."],
        ["« N’a pas les moyens »", "Budget annoncé : 240 000 €. Accord de la banque à confirmer."],
        ["« Fait perdre du temps »", "Pas de projet daté. À recontacter en mars."],
      ]} />
      <p>Laissez de côté ce qui ne sert pas le projet immobilier : la santé, les convictions, la vie privée.</p>
    </> },
    { id: "vendeur", titre: "En parler au vendeur", corps: <>
      <p>Un vendeur n’attend pas un compliment sur sa maison. Il veut savoir si quelqu’un va l’acheter, et sinon pourquoi. Trois éléments suffisent : ce qui s’est passé, ce qui est ressorti, ce que vous faites maintenant.</p>
      <blockquote><p>« Bonjour Madame, la visite de 14 h s’est bien passée. Ils ont aimé le jardin et le calme. La cuisine les freine, ils la referaient entièrement. Ils demandent si la toiture a été reprise : auriez-vous une facture ? Je les rappelle jeudi. »</p></blockquote>
      <p>Ce message tient dans un SMS. Il montre que vous avez écouté, et il donne au vendeur quelque chose à faire.</p>
    </> },
    { id: "prix", titre: "Quand le même frein revient", corps: <>
      <p>Un visiteur qui trouve la maison chère donne un avis. Quand la remarque revient visite après visite, ce n’est plus un avis isolé. C’est là que vos comptes rendus deviennent précieux : vous ne dites plus « je pense qu’il faut baisser », vous montrez ce qui a été dit, et quand.</p>
      <p>Gardez les noms et les budgets pour vous. Le vendeur a besoin des remarques, pas de l’identité de ceux qui les ont faites.</p>
    </> },
    { id: "bon-de-visite", titre: "Et le bon de visite ?", corps: <p>Ce n’est pas le même document. Le bon de visite sert à prouver que vous avez fait visiter le bien. Il n’a pas la valeur d’un mandat et ne donne pas lieu à des honoraires. Le compte rendu, lui, sert à vendre.</p> },
    { id: "pilot-immo", titre: "Dans PILOT IMMO", corps: <p>Sur votre téléphone, l’écran de visite réunit l’adresse, le visiteur et le compte rendu. Vous touchez les réponses les plus courantes, vous complétez si besoin. Sans réseau, le compte rendu reste sur l’appareil et part au retour de la connexion. Une visite passée sans compte rendu remonte sur votre tableau de bord.</p> },
  ],
  reserve: "Repères vérifiés en décembre 2026 à partir de ces sources. L’exemple et le message sont fictifs.",
  sources: [
    { titre: "CNIL, zones de commentaires : les bons réflexes pour ne pas déraper", href: "https://www.cnil.fr/fr/zones-bloc-note-et-commentaires-les-bons-reflexes-pour-ne-pas-deraper" },
    { titre: "Justice.fr, obligations de l’agent immobilier envers ses clients", href: "https://www.justice.fr/fiche/vente-immobiliere-obligations-agent-immobilier-clients" },
  ],
};
