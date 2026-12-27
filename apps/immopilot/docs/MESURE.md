# Mesurer sans espionner

PILOT IMMO compte lui-même ce qui se passe sur son site. Aucun outil extérieur, aucun cookie, rien d’écrit sur l’appareil du visiteur : il n’y a donc pas de bandeau à afficher. Les résultats se lisent dans `/pilotage`.

## Ce qui est compté

| Demande | Événement | D’où il vient |
|---|---|---|
| Page consultée | `page_vue` | navigateur |
| Clic sur un bouton d’inscription | `cta`, avec l’endroit : en-tête, premier écran, démonstration, tarifs, appel final, article, pied de page | navigateur |
| Clic sur les tarifs | `tarifs_clic`, et `tarifs_vus` quand la section s’affiche | navigateur |
| Choix mensuel ou annuel | `formule_mensuelle`, `formule_annuelle` | navigateur |
| Inscription commencée | `inscription_commencee`, au premier champ rempli | navigateur |
| Inscription terminée | `inscription_terminee` | serveur |
| Moyen de paiement collecté, essai commencé | `carte_enregistree`, `essai_commence` | message signé de Stripe |
| Abonnement converti | `abonnement_converti`, au premier paiement réel | message signé de Stripe |
| Résiliation, fin | `resiliation`, `abonnement_termine` | message signé de Stripe |
| Paiement échoué | `paiement_echoue` | message signé de Stripe |

Tout ce qui touche à l’argent vient de Stripe et du serveur, jamais du navigateur : un visiteur ne peut pas fausser ces chiffres, et aucun ne compte deux fois.

**Jamais enregistré** : nom, email, adresse IP, navigateur, page d’origine, contenu d’un champ, numéro de carte. Un numéro tiré au hasard relie les actions d’une même visite ; il disparaît quand la page se ferme. Une visite dure donc tant que la page reste ouverte. Les événements sont effacés au bout de treize mois.

**Jamais comptés** : les robots, et les visiteurs dont le navigateur demande à ne pas être suivi (Do Not Track, Global Privacy Control). L’application elle-même n’est pas mesurée.

## Lire le tableau

| Indicateur | Calcul |
|---|---|
| Taux de clic | visites avec un clic d’inscription ÷ visites |
| Démarrage de l’inscription | visites où un champ est rempli ÷ visites avec un clic |
| Finalisation | comptes créés ÷ inscriptions commencées |
| Démarrage de l’essai | essais commencés ÷ comptes créés |
| Conversion | essais devenus abonnements ÷ essais **terminés** pendant la période |
| Répartition | part du mensuel et de l’annuel parmi les abonnés du jour |
| Résiliations | demandes faites pendant la période |
| Fidélité | abonnés encore là 1, 3, 6 et 12 mois après leur premier paiement, parmi ceux qui ont cette ancienneté |

Un tiret signifie qu’il n’y a pas assez d’informations pour calculer. Rien n’est estimé.

Trois limites à garder en tête :

- le nombre de visites est un peu inférieur à la réalité, à cause des visiteurs non suivis ;
- « comptes créés » peut dépasser « inscriptions commencées » pour la même raison : le taux affiche alors un tiret ;
- avec des clés de test, les comptes et abonnements viennent de vos propres essais. Ils sont marqués comme tels et disparaissent du tableau en mode réel.

## Comparer deux versions de la page d’accueil

La structure est prête et **à l’arrêt**. Le premier objectif est d’avoir assez de visites avec une bonne page, pas de tester.

`src/content/experience.ts` permet de changer cinq choses : le titre, le sous-titre, le texte du bouton principal, l’écran ouvert dans la démonstration, l’ordre des sections.

1. **Une seule question à la fois.** Exemple : « Un titre qui parle des relances amène-t-il plus de clics ? » Écrire la question et le résultat attendu avant de commencer.
2. Ajouter une version à côté de `reference`, donner un nouvel `id` au test, une date de début, et passer `active` à vrai. Déployer.
3. Regarder la version avant tout le monde : `/v/nom-de-la-version`, réservé à l’administration.
4. Attendre. Le tableau de `/pilotage` refuse de conclure avant deux semaines, et tant que le nombre de visites calculé n’est pas atteint. À 5 % de clics, il faut environ 5 000 visites **par version** pour voir une différence d’un quart.
5. Lire la phrase affichée : *mieux*, *moins bien* ou *pas de différence nette*. Quelques clics d’écart ou une préférence personnelle ne sont pas un résultat.
6. Garder la gagnante comme nouvelle référence, repasser `active` à faux, noter la question et la réponse ci-dessous.

Le même visiteur revoit la même version, sans que rien soit écrit chez lui : elle est déduite de son réseau et de son navigateur. L’adresse de la page ne change pas, et Google voit toujours la référence.

| Test | Question | Dates | Visites | Décision |
|---|---|---|---|---|
| | | | | |

## Pour la personne qui reprend le code

- `src/lib/mesure/evenements.ts` : la liste fermée des événements, des endroits et des pages. Tout le reste est refusé par `/api/mesure`.
- `src/lib/mesure/experience.ts` : attribution des versions et règle de conclusion, couvertes par `tests/unit/experience.test.mts`.
- `measure_summary` (migration `20261227000300_mesure.sql`) : les totaux, réservés au serveur, vérifiés sur un jeu connu dans `tests/db`.
- `e2e/site.test.mjs` vérifie qu’un parcours réel est compté juste, sans cookie, et qu’un refus de suivi est respecté.
