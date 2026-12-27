# Plan du projet

## Fait

| Phase | Contenu |
|---|---|
| Socle | Comptes, espaces, invitations, cinq rôles, base séparée par agence, ordinateur et téléphone |
| Métier | Clients, biens, estimations, mandats, agenda, visites et mode terrain, ventes, tâches, documents, annonces, statistiques, alertes |
| Commercialisation, 1 : audit et stratégie | [docs/STRATEGIE_COMMERCIALE.md](docs/STRATEGIE_COMMERCIALE.md) : proposition de valeur, profils, objections, prix, parcours, textes |
| 2 : nom et périmètre | PILOT IMMO. Assistant, dictée et modèles d’IA retirés du code, des réglages et des dépendances. Aucune donnée effacée |
| 3 : site public | Page d’accueil avec de vraies captures, tarifs, questions, pages légales, blog de trois articles |
| 4 : inscription et abonnement | Une offre, deux prix, essai de 30 jours, carte avant l’essai, factures, changement de formule, résiliation en deux clics |
| 5 : référencement, mesure, tests A/B | Données pour Google, tableau de suivi sans cookie, structure de comparaison prête et à l’arrêt |
| 6 : vérifications | Tests automatiques et relecture visuelle à six tailles d’écran |

## Reste à faire avant de vendre

Ce sont des comptes à ouvrir et des décisions, pas du développement. Dans l’ordre, avec le détail dans [docs/MISE_EN_SERVICE.md](docs/MISE_EN_SERVICE.md) :

1. nom de domaine, après vérification de la marque à l’INPI ;
2. envoi des emails ;
3. compte Stripe réservé à PILOT IMMO, d’abord en mode test, avec les vérifications du guide ;
4. identité de l’éditeur, TVA, relecture des pages légales par un professionnel ;
5. offres payantes de Vercel et de Supabase, puis passage en réel.

## Suite proposée, par ordre d’utilité

1. **Import d’un fichier de contacts.** C’est le premier frein d’un agent qui a déjà un tableur, et la question revient dans la FAQ.
2. **Une semaine avec une vraie agence**, sur ses propres dossiers, avant toute publicité.
3. **Vérification sur de vrais téléphones**, iPhone et Android.
4. **Échanges d’agenda** avec Google et Outlook.
5. **Diffusion des annonces** vers les portails, avec un contrat à passer avec chacun.
6. **Signature électronique** des mandats.

Un premier test A/B n’a de sens qu’avec plusieurs milliers de visites : voir [docs/MESURE.md](docs/MESURE.md).
