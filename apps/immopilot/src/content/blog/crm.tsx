import Link from "next/link";
import { Tableau } from "@/components/site/texte";
import { ESSAI_JOURS, montant } from "@/content/offre";
import type { Article } from "./types";
export const crm: Article = {
  slug: "passer-excel-crm-immobilier", theme: "Organisation", publie: "2026-12-27", minutes: 6,
  titre: "Passer du carnet ou d’Excel à un CRM immobilier, sans tout arrêter",
  seo: "Passer d’Excel à un CRM immobilier : par où commencer",
  description: "Cinq questions pour savoir si vous avez besoin d’un CRM immobilier, quoi saisir en premier, quoi laisser de côté et comment juger après trente jours.",
  intro: <p>Un carnet ne tombe pas en panne. Un tableur fait ce qu’on lui demande. S’ils vous suffisent, gardez-les : un logiciel de plus ne vend pas de maisons. Cet article sert à savoir où vous en êtes et, s’il est temps de changer, à le faire sans interrompre vos ventes.</p>,
  sections: [
    { id: "test", titre: "Le test des cinq questions", corps: <>
      <p>Prenez une vente en cours. Sans rien préparer, répondez :</p>
      <ol>
        <li>Quand avez-vous parlé au vendeur pour la dernière fois, et de quoi ?</li>
        <li>Quels acquéreurs de votre fichier cherchent ce type de bien ?</li>
        <li>Quelle pièce manque au dossier ?</li>
        <li>Que doit-il se passer ensuite, et quel jour ?</li>
        <li>Un collègue pourrait-il répondre à votre place ?</li>
      </ol>
      <p>Si toutes les réponses viennent du même endroit, votre organisation tient. Ne changez rien. Si vous avez ouvert un carnet, un tableur, vos SMS et votre agenda, ce n’est pas un manque de rigueur. Vos informations ne sont pas reliées entre elles.</p>
    </> },
    { id: "difference", titre: "Ce qu’un CRM fait, et qu’un tableur ne fait pas", corps: <>
      <p>Un tableur range des lignes. Un CRM immobilier, c’est-à-dire un logiciel de suivi des clients pensé pour votre métier, relie des dossiers. L’acquéreur est relié à sa recherche, la recherche aux biens qui correspondent, le bien à son mandat et à son propriétaire, la visite à tous les deux.</p>
      <p>Vous notez une information une seule fois, et vous la retrouvez depuis le client, le bien ou le rendez-vous. C’est la vraie différence, et elle se voit quand le téléphone sonne.</p>
    </> },
    { id: "commencer", titre: "Commencer par ce qui est vivant", corps: <>
      <p>L’erreur classique est de vouloir tout recopier. Commencez par ce qui peut avancer cette semaine :</p>
      <Tableau entetes={["Dans l’ordre", "Pourquoi"]} lignes={[
        ["1. Les ventes en cours", "Une offre ou un compromis ne supporte pas l’oubli."],
        ["2. Les mandats en vigueur", <>Ils ont des dates. <Link key="m" href="/blog/suivre-ses-mandats-immobiliers">Voici lesquelles suivre</Link>.</>],
        ["3. Les acquéreurs eus au téléphone ce mois-ci", "Ce sont eux qui rappelleront."],
        ["4. Les rendez-vous à venir", "Reliés au client et au bien, ils préparent la visite."],
      ]} />
      <p>Le reste attend. Quand un ancien contact rappelle, créez sa fiche à ce moment-là. Vous saisirez une information à jour, au lieu d’en recopier une périmée.</p>
    </> },
    { id: "laisser", titre: "Ce qu’il vaut mieux laisser derrière vous", corps: <>
      <ul>
        <li><strong>Les contacts trop anciens.</strong> Pour un prospect qui n’est pas devenu client, la CNIL donne un repère : trois ans après la collecte ou le dernier contact venu de lui.</li>
        <li><strong>Les doublons.</strong> Deux fiches pour la même personne, c’est une relance faite deux fois, ou pas du tout.</li>
        <li><strong>Les jugements.</strong> « Pas sérieux » n’aide personne, et la personne concernée peut demander à le lire.</li>
      </ul>
      <p>Changer d’outil est le meilleur moment pour faire ce tri.</p>
    </> },
    { id: "deux-semaines", titre: "Les deux premières semaines", corps: <>
      <p>Gardez votre carnet à portée de main. Mais décidez quel outil fait foi, et un seul. Sinon, vous travaillez deux fois.</p>
      <ol>
        <li><strong>Le premier jour :</strong> une vente en cours, du vendeur à l’acquéreur, avec sa prochaine action.</li>
        <li><strong>La première semaine :</strong> vos mandats en vigueur et vos rendez-vous à venir. Chaque visite se termine par un <Link href="/blog/compte-rendu-de-visite-immobiliere">compte rendu</Link>.</li>
        <li><strong>La deuxième semaine :</strong> vos acquéreurs actifs et leurs critères. À chaque appel, vous ouvrez la fiche et vous notez l’échange.</li>
      </ol>
    </> },
    { id: "juger", titre: "Juger au bout de trente jours", corps: <>
      <p>Refaites le test des cinq questions sur une autre vente. Puis regardez trois choses :</p>
      <ul>
        <li>Avez-vous encore ouvert votre ancien tableau, et pour y chercher quoi ?</li>
        <li>Combien de vos ventes en cours ont une prochaine action datée ?</li>
        <li>Un vendeur vous a-t-il appelé pour des nouvelles que vous auriez dû lui donner ?</li>
      </ul>
      <p>Si rien n’a changé, arrêtez. Un outil que l’on remplit sans jamais le consulter est une corvée de plus.</p>
    </> },
    { id: "choisir", titre: "Les questions à poser avant de choisir", corps: <>
      <ul>
        <li>Le prix est-il par personne ou pour toute l’agence ?</li>
        <li>Y a-t-il un engagement, et comment résilie-t-on ?</li>
        <li>Puis-je récupérer toutes mes données, et sous quelle forme ?</li>
        <li>Où sont-elles hébergées ?</li>
        <li>Que se passe-t-il sur un téléphone, pendant une visite, sans réseau ?</li>
        <li>Qu’est-ce que le logiciel ne fait pas ?</li>
      </ul>
      <p>La dernière est la plus utile. Un éditeur qui y répond clairement vous évite une mauvaise surprise.</p>
    </> },
    { id: "pilot-immo", titre: "Nos réponses, pour PILOT IMMO", corps: <>
      <p>Le prix est de {montant("mensuel")} ou de {montant("annuel")} pour toute l’agence, après {ESSAI_JOURS} jours gratuits. La résiliation se fait en ligne. Vos listes s’exportent pour un tableur, et toutes vos fiches en un seul fichier. La base de données et les fichiers sont à Paris.</p>
      <p>Ce qu’il ne fait pas : diffuser vos annonces sur les portails, envoyer vos emails à votre place, faire signer des documents en ligne, se synchroniser avec Google Agenda ou Outlook. L’import d’un fichier de contacts n’est pas encore disponible. Il faut donc saisir vos fiches, et l’ordre proposé plus haut prend tout son sens.</p>
    </> },
  ],
  reserve: "Repères de la CNIL vérifiés en décembre 2026.",
  sources: [
    { titre: "CNIL, gestion des clients et des prospects : que faire ?", href: "https://cnil.fr/fr/cnil-direct/question/gestion-des-clients-et-prospects-que-faire" },
    { titre: "CNIL, zones de commentaires : les bons réflexes pour ne pas déraper", href: "https://www.cnil.fr/fr/zones-bloc-note-et-commentaires-les-bons-reflexes-pour-ne-pas-deraper" },
  ],
};
