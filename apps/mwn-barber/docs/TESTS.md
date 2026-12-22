# Rapport de tests

Les résultats ci-dessous sont ceux **réellement obtenus** le 21 décembre 2026, sur l'environnement décrit plus bas. Aucun résultat n'est extrapolé. Ce qui n'a pas pu être vérifié est listé dans [Limites et points non vérifiés](#limites-et-points-non-vérifiés).

## Résumé

| Suite | Fichiers | Tests | Résultat |
|---|---|---|---|
| Unitaires (`tests/unit`) | 8 | 58 | **58 réussis** (22 décembre) |
| Base de données (`tests/db`) | 6 | 65 | **65 réussis** (22 décembre) |
| Intégration file d'e-mails (`tests/integration`) | 1 | 6 | **6 réussis** (22 décembre) |
| Bout en bout Playwright (`tests/e2e`) : bureau et iPhone | 5 | 21 | **21 réussis** (52 s) |
| ESLint (règles React Compiler incluses) | — | — | 0 erreur |
| TypeScript strict (`tsc --noEmit`) | — | — | 0 erreur |
| Compilation de production (`next build`) | — | — | Réussie |

La suite de bout en bout a été lancée plusieurs fois de suite sans échec intermittent, dont une dernière fois après les retouches de design finales.

Le 22 décembre, après le correctif des coordonnées propres à chaque réservation (migration `20261222000100`), les suites unitaires, base de données et intégration, ESLint et TypeScript ont été relancées. La suite de bout en bout ne l'a pas été.

## Environnement de test

- **Base** : Postgres 16, avec les migrations de `supabase/migrations/` appliquées telles quelles.
- **API** : PostgREST 12 et Supabase Auth (GoTrue), lancés par `scripts/local-stack/` sans Docker, puisque les images Docker n'étaient pas téléchargeables. Ce sont les mêmes composants que Supabase. Voir [SETUP.md](SETUP.md#développement-local).
- **E-mails** : faux serveur Resend local, avec simulation de pannes et idempotence. **Aucun e-mail réel n'a été envoyé.**
- **Agenda** : serveur CalDAV Radicale local et serveur HTTP local pour les liens ICS. **Aucun compte Apple n'a été utilisé.**
- **Navigateur** : Chromium (Playwright 1.63).
  - Projet « bureau » : 1360 × 900, `fr-FR`, Europe/Paris.
  - Projet « iphone » : profil iPhone 15 (393 × 659, tactile, densité 3).
- **Données de test séparées des données réelles** :
  - noms de famille « E2E », adresses `@e2e.test`, `@integration.test`, `@example.test` ;
  - périodes bloquées préfixées « E2E » ;
  - tout est supprimé automatiquement en fin de suite ;
  - les tests refusent de s'exécuter si l'adresse de la base ou de Supabase n'est pas locale.

## Commandes

```bash
# Unitaires (aucune dépendance)
pnpm test:unit

# Base de données : base Postgres jetable (une base temporaire est créée puis supprimée)
MWN_TEST_DB_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres pnpm test:db

# Tout Vitest, intégration comprise (pile locale démarrée)
MWN_TEST_DB_URL=… MWN_INTEGRATION=1 pnpm test

# Bout en bout : pile locale + application sur http://localhost:3100
pnpm dev -p 3100 &
MWN_E2E=1 pnpm test:e2e
```

## Les 20 scénarios du cahier des charges

| # | Scénario | Test | Ce qui est vérifié |
|---|---|---|---|
| 1 | Connexion admin | e2e `01` | Mauvais mot de passe refusé avec un message ; bon mot de passe → tableau de bord « Aujourd'hui » |
| 2 | Protection des routes | e2e `02`, db `security` (24 tests) | Les pages `/admin/*` redirigent vers la connexion. Côté API, sans session : aucune réservation, fiche client ou adresse lisible. Tâche planifiée sans secret → 401. Lien d'abonnement inconnu → 404. Lien de suivi falsifié refusé |
| 3 | Demande publique | e2e `03`, unit `tokens-crypto` | Parcours complet. Statut « en attente », jamais « confirmé ». Le suivi n'affiche pas l'adresse. Anti-robot : un formulaire envoyé moins de 2,5 s après son affichage est refusé (test unitaire) |
| 4 | E-mail admin | e2e `04` | « Nouvelle demande de réservation — MWN BARBER » reçu, bouton « Voir la réservation » menant à la fiche |
| 5 | Acceptation | e2e `05` | Statut « acceptée, attente client ». E-mail « Ta demande a été acceptée » avec « Confirmer mon rendez-vous ». « Envoyé » affiché seulement après acceptation par le fournisseur |
| 6 | Refus | e2e `06` | Motif transmis dans « Mise à jour de ta demande ». Créneau de nouveau proposé |
| 7 | Confirmation client | e2e `07` | Le lien confirme ; la page passe à « C'est confirmé ». E-mail « Rendez-vous confirmé » avec `.ics`. Un lien réutilisé ne refait rien |
| 8 | Expiration | e2e `08`, db `bookings` | Une acceptation non confirmée expire, le client est prévenu et le créneau libéré. *Méthode : l'échéance est avancée en base, puis la tâche planifiée est lancée, au lieu d'attendre 24 h* |
| 9 | Ajout manuel | e2e `09` | « AJOUTER UN RENDEZ-VOUS » : confirmé par défaut, marqué « Manuel », e-mail au choix. Le créneau disparaît de la page publique |
| 10 | Création depuis le calendrier | e2e `10`, `10 bis` | Clic sur une heure libre → formulaire pré-rempli → rendez-vous visible à sa place. Glisser-déposer : rien n'est modifié avant validation, puis ancien et nouvel horaire figurent dans l'historique |
| 11 | Modification | e2e `11` | Déplacement : changement tracé (avant/après), e-mail « Ton rendez-vous a été modifié » |
| 12 | Annulation | e2e `12` | Créneau libéré, client prévenu, motif conservé |
| 13 | Client existant | e2e `13`, db `bookings` | Rattachement à une fiche existante. Même téléphone mais autre nom → nouvelle fiche, **aucune fusion automatique**. Mêmes nom et e-mail → même fiche |
| 14 | Blocage de créneaux | e2e `14`, db `bookings` | Après « Bloquer une période », plus aucun créneau proposé dessus, y compris un créneau qui déborderait dans la période. Une demande envoyée directement au serveur est refusée. Le déblocage rouvre les créneaux |
| 15 | Double réservation | e2e `15`, db `bookings` | Deux demandes simultanées : une seule passe. Créneau pris pendant la saisie : refus clair et retour au choix d'horaire. En base, 8 demandes parallèles sur le même créneau donnent 1 réussite, et la contrainte d'exclusion bloque même une écriture directe |
| 16 | Synchronisation calendrier | e2e `16`, db `calendar*`, unit `ics` | Lien d'abonnement contenant le rendez-vous confirmé. CalDAV (Radicale) : événement écrit dans le calendrier choisi. Périodes occupées importées sans titre et bloquant les créneaux. Lecture ICS : récurrences, exceptions, journées entières, fuseaux |
| 17 | Échec d'e-mail | e2e `17`, intégration (5 tests) | Panne du fournisseur : la réservation reste intacte, « Échec » est affiché, avec une notification. « Renvoyer » crée un nouveau lien de confirmation. Les erreurs temporaires sont retentées et chaque tentative est journalisée |
| 18 | Fin de la promotion | e2e `18`, unit `offer`, db `bookings` | 5 € pour un rendez-vous jusqu'au 4 janvier 2027 inclus, 10 € à partir du 5. Le prix enregistré ne change plus ensuite |
| 19 | Confidentialité de l'adresse | e2e `03`, `07` ; unit `email-templates` | Adresse absente de la page de réservation, du suivi et des e-mails avant confirmation (texte brut et HTML échappé). Présente uniquement après confirmation |
| 20 | Responsive iPhone | e2e `20` (×2, projet iphone) | Réservation complète au doigt, aucun débordement horizontal, champs ≥ 16 px. Toutes les pages admin tiennent dans l'écran. Navigation basse visible. Vue « jour » par défaut. Formulaire « + » utilisable à l'écran |

## Autres vérifications automatisées

- **Unitaires (55)** :
  - créneaux, dont les changements d'heure du 28 mars et du 31 octobre 2027, le temps tampon, les trajets et les blocages ;
  - tarif de l'offre ;
  - téléphones, jours fériés, distances ;
  - jetons signés et chiffrement AES-256-GCM ;
  - ICS (pliage des lignes, échappement, récurrences) ;
  - modèles d'e-mails :
    - objets et boutons exacts ;
    - jamais « MWN OS » ;
    - note interne jamais incluse ;
    - échappement contre l'injection HTML ;
    - `.ics` seulement si le rendez-vous est confirmé.
  - Une vérification par mutation a été faite : en cassant volontairement la règle de fin d'offre et celle de confidentialité de l'adresse, les tests correspondants échouent bien.
- **Base de données (62)** :
  - règles métier ;
  - droits par rôle (anonyme, connecté non admin, admin, serveur) ;
  - secrets illisibles depuis l'API ;
  - journal d'audit sans secret ;
  - limitation de fréquence ;
  - file d'e-mails sans double traitement ;
  - effacement RGPD avec anonymisation ;
  - statistiques séparant « confirmés » et « terminés ».
- **Intégration (5)** :
  - envoi réel à travers la file vers le faux Resend ;
  - idempotence ;
  - nouvelle tentative après une erreur 500 ;
  - pièce jointe `.ics` ;
  - échec définitif (422) puis renvoi ;
  - rappel ignoré pour un rendez-vous annulé.

## Défauts trouvés par les tests, puis corrigés

| Défaut | Correction |
|---|---|
| Après confirmation, la page restait sur « Confirmer ». Elle et les messages d'annulation affirmaient aussi que l'e-mail était déjà envoyé | Rafraîchissement après l'action. Textes corrigés : « arrive par e-mail », jamais « envoyé » sans la réponse du fournisseur |
| Débordement horizontal de la page de réservation sur iPhone (1324 px) | Grille corrigée (`grid-cols-1`, `min-w-0`) |
| Un e-mail « acceptée » en échec ne pouvait jamais être renvoyé : le lien est effacé après l'échec | Migration `0800` : le renvoi crée un nouveau lien et désactive l'ancien |
| Après une panne du fournisseur, seuls 10 e-mails partaient par action | La file est vidée par lots, dans une limite de temps |
| 19 erreurs des règles React Compiler (état mis à jour dans des effets, lecture de l'heure au rendu…) | Composants réécrits ; 0 erreur |
| Trouvé en production pendant un essai réel (22 décembre) : un client déjà connu (même nom, même téléphone) qui faisait une demande avec une autre adresse recevait l'accusé de réception à cette adresse, mais l'e-mail « acceptée » et les suivants partaient à l'adresse de sa fiche | Migration `20261222000100` : l'adresse et le téléphone saisis sont gardés sur la réservation quand ils diffèrent de la fiche, et tous les e-mails de la réservation y partent. La fiche n'est jamais modifiée par un visiteur. 4 tests ajoutés (base de données et intégration), qui échouent sans le correctif |

Revue visuelle finale (captures bureau et iPhone) :

- l'icône « + » du bouton latéral était écrasée par le texte : corrigé ;
- le texte tertiaire était à 4,4:1 sur les surfaces surélevées : ajusté pour atteindre 4,6:1 ;
- au survol, le bouton « danger » était à 4,4:1 : il passe en texte blanc ;
- le focus clavier était invisible sur le choix du calendrier : ajouté ;
- une demande à domicile dont l'adresse n'avait pas pu être localisée ne le signalait pas sur la fiche : la mention « Distance non vérifiée » est ajoutée.

## Limites et points non vérifiés

1. **iCloud n'a pas été testé avec un vrai compte Apple.** Le code utilise le protocole CalDAV standard, validé contre Radicale. Il faut faire la vérification de [CALENDRIER-APPLE.md](CALENDRIER-APPLE.md#vérification-à-faire-avec-le-vrai-compte-apple) avec le compte du barbier. D'ici là, la connexion Apple doit être considérée comme **non vérifiée**.
2. **Resend réel non testé** : aucun e-mail réel n'a été envoyé. Le format des requêtes suit l'API Resend (`POST /emails`, `Idempotency-Key`). À valider avec le bouton « Envoyer un e-mail de test » une fois la clé et le domaine configurés.
3. **Supabase hébergé partiellement testé** : le 21 décembre 2026, les 8 migrations ont été appliquées sans erreur sur un projet supabase.com (Postgres 17, Paris). Le schéma obtenu est identique à celui de la base locale testée : empreintes MD5 du corps des 49 fonctions, des colonnes, des contraintes et des règles RLS. Droits vérifiés : 0 droit pour le rôle anonyme, RLS active sur toutes les tables, temps réel actif sur `bookings` et `notifications`. Les parcours n'ont pas encore été exécutés sur cette base. Les tests ci-dessus ont tourné sur la base locale (Postgres 16 avec PostgREST et Supabase Auth).
4. **Temps réel (Supabase Realtime) non testé localement**, car le service Realtime ne fait pas partie de la pile locale. L'actualisation de secours (toutes les 60 s et au retour sur l'application) est en place.
5. **Vercel partiellement testé** : le build sur Vercel réussit (21 décembre 2026, commit `b89e27c`, toutes les routes compilées). L'exécution n'a pas encore pu être testée : sans base Supabase reliée, `/reserver` répond 500 « Variable d'environnement manquante : NEXT_PUBLIC_SUPABASE_URL », comme le confirment les journaux Vercel. La tâche planifiée n'a pas encore tourné sur Vercel. La route `/api/cron/tick` a été vérifiée localement : 401 sans secret ou avec un mauvais secret, 200 avec le bon. Sur l'offre Hobby, l'intervalle minimal est de 15 minutes.
6. **Safari / WebKit** : le projet « iphone » utilise Chromium avec le profil iPhone 15 (taille, tactile, densité). Le rendu Safari réel n'a pas été testé.
7. **Glisser-déposer au doigt** volontairement remplacé par la feuille « Déplacer » sur écran tactile. Le glisser-déposer est réservé à la souris, où il est fiable et testé.
8. **Géocodage réel** (Géoplateforme IGN) non appelé pendant les tests, qui le simulent. Comportement prévu :
   - une commune de la liste « toujours acceptées » passe toujours ;
   - si le service ne répond pas et qu'un rayon est fixé, la demande passe et la fiche affiche « Distance non vérifiée » : le barbier tranche en acceptant ou en refusant.
9. **Mentions légales** : l'identité de l'exploitant et celle de l'hébergeur restent à compléter par le propriétaire (voir [SETUP.md](SETUP.md#6-mentions-légales-à-compléter)).
10. **Contrôle des blocages** : à la création d'une période bloquée, l'avertissement sur les rendez-vous existants qui la chevauchent ne tient pas compte du temps tampon entre clients. Les créneaux publics, eux, en tiennent compte.
