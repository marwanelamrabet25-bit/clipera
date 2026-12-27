# PILOT IMMO : stratégie éditoriale du blog

Le blog sert deux choses : être utile à un agent immobilier qui ne connaît pas PILOT IMMO, et répondre à des recherches précises sur Google. Il ne sert pas à publier souvent.

## La règle

**Un article par mois au plus, et aucun s’il n’y a rien de solide à dire.** Rien n’est publié automatiquement. Un article part en ligne quand il passe ces contrôles :

1. Il répond à une question qu’un agent se pose vraiment, et la réponse arrive dans le premier tiers.
2. Il contient quelque chose à utiliser le jour même : une liste, un tableau, un exemple rempli, une phrase à reprendre.
3. Chaque règle de droit ou recommandation officielle est reliée à une source. Ce qui n’a pas pu être vérifié n’est pas écrit.
4. Aucun chiffre sans source. Aucune étude citée de seconde main sans lien.
5. PILOT IMMO n’apparaît qu’à la fin, dans une seule partie, avec ce qu’il fait et ce qu’il ne fait pas.
6. Un article sur le droit porte la mention « ne remplace pas un conseil juridique » et la date de vérification.

## Articles publiés

| Article | Recherche visée | Ce que le lecteur emporte |
|---|---|---|
| Compte rendu de visite : quoi noter en sortant, quoi dire au vendeur | compte rendu visite immobilière, suivi des clients immobiliers | Six points à noter, un message type pour le vendeur |
| Suivre ses mandats : le numéro, l’échéance et la dénonciation | gestion des mandats immobiliers, registre des mandats | Neuf colonnes à tenir, un rituel hebdomadaire |
| Passer du carnet ou d’Excel à un CRM immobilier, sans tout arrêter | CRM immobilier, logiciel pour agent immobilier | Un test en cinq questions, un ordre de saisie |

## Pistes suivantes, par ordre d’intérêt

| Sujet | Recherche visée | À vérifier avant d’écrire |
|---|---|---|
| Préparer un rendez-vous d’estimation : les questions, les pièces, la suite | estimation immobilière agent, prise de mandat | Obligations d’affichage des honoraires, DPE |
| Les pièces à réunir avant un compromis de vente | documents compromis de vente | Liste des diagnostics et leur durée de validité, à jour, sur service-public.fr |
| Relancer un acquéreur sans le lasser | relance client immobilier | Règles de la CNIL sur la prospection par email et SMS |
| Reprendre les dossiers d’un collègue absent | organisation agence immobilière | Partage d’accès, droits par collaborateur |
| Durées de conservation des dossiers clients en agence | RGPD agence immobilière | Référentiel CNIL de la gestion commerciale, durées propres à la loi Hoguet et à la lutte contre le blanchiment |

## Où tout se trouve

- Un article est un fichier dans `src/content/blog/`. Copier un article existant garde la bonne structure : titre, titre pour Google (60 signes), description (150 signes), sections, sources, réserve.
- Il apparaît sur le site une fois ajouté à la liste de `src/content/blog/index.ts`. Le plan du site et les données pour Google suivent tout seuls.
- Une correction de fond se signale avec `misAJour`, qui affiche la nouvelle date.
- Chaque article renvoie vers au moins un autre, et l’inverse.

## Mesurer sans se tromper

Google Search Console montre les recherches qui amènent à chaque article (voir `docs/REFERENCEMENT.md`). Le tableau `/pilotage` montre combien de visites d’articles mènent au bouton d’essai. Un article se juge au bout de trois mois au moins, pas au bout d’une semaine.
