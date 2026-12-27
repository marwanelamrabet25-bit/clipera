# Architecture

Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Radix, Supabase (PostgreSQL, Auth, Storage), Stripe, Zod, React Hook Form, Recharts.

## Organisation

```
src/app/(site)      site public : accueil, blog, pages légales
src/app/(tunnel)    inscription, choix de la formule, carte
src/app/(auth)      connexion, invitation, mot de passe
src/app/(app)       l’application, derrière une session, et la page privée /pilotage
src/app/(print)     fiche commerciale imprimable
src/app/api         messages de Stripe, passage quotidien, mesure, exports, état du service
src/content         tous les textes du site, l’offre, l’identité de l’éditeur, les articles, le test A/B
src/components      un dossier par module, plus ui/ (communs), site/, tunnel/ et shell/ (cadre)
src/lib             règles métier, validation, accès aux données
src/lib/abonnement  tout ce qui touche à Stripe
src/lib/mesure      événements, tableau de suivi, attribution des versions
supabase            migrations, emails de connexion, configuration locale
tests · e2e         calculs et base · parcours navigateur
scripts             démonstration, captures du site
```

Pour changer un texte, un prix ou l’identité de l’éditeur, `src/content` suffit.

## Le chemin d’une écriture

1. Validation Zod (`lib/schemas.ts`), dans le navigateur puis de nouveau sur le serveur.
2. Action serveur (`lib/actions`) : session vérifiée, erreurs traduites en français.
3. `lib/services.ts`, seul endroit qui écrit les données métier.
4. PostgreSQL applique les droits avec l’identité de la personne, puis les déclencheurs écrivent l’historique et le journal.

La clé serveur de Supabase, qui contourne les droits, ne sert qu’aux abonnements, à la mesure et à la suppression d’un compte.

## L’abonnement

**Stripe fait foi.** L’application ne se fie ni au navigateur, ni au contenu d’un message : à chaque signal, elle relit l’abonnement chez Stripe et recopie son état dans la table `subscriptions` (`lib/abonnement/synchro.ts`).

| Signal | Rôle |
|---|---|
| `/api/stripe/webhook` | Messages signés de Stripe. Un message rejoué n’a d’effet qu’une fois ; un message arrivé dans le désordre ne peut pas écraser un état plus récent |
| `/abonnement/retour` | Ouvre l’espace dès le retour de la carte, sans attendre le message |
| `/api/cron/abonnements` | Chaque jour : rattrape les messages perdus, envoie les rappels, efface les mesures anciennes |

**Qui ouvre l’accès.** `subscriptions.access_until`, et rien d’autre. Des règles restrictives dans la base bloquent tout ajout et toute modification quand la date est passée. L’espace reste lisible, exportable et supprimable. Une personne qui modifierait la page dans son navigateur n’obtiendrait rien.

**Un essai par personne et par espace** (`trial_uses`), vérifié sur le serveur. Une seconde inscription est possible, mais elle est payante dès le départ, et l’écran le dit avant la carte.

**Emails.** Neuf modèles dans `lib/abonnement/emails.ts`. Chacun part une seule fois, seulement depuis un message de Stripe ou le passage quotidien, et repart si l’envoi a échoué.

**Ouverture des inscriptions.** `manques()` et `constater()` (`lib/abonnement/stripe.ts`) vérifient les réglages, puis l’offre et la réception des messages chez Stripe. S’il manque quelque chose, le site n’ouvre pas de compte et ne demande pas de carte. Avec des clés de test sur le site public, seul le lien privé de `/pilotage` ouvre l’inscription.

**Résiliation.** Deux clics dans Paramètres, réversible jusqu’à la date. Supprimer son espace ou son compte arrête d’abord l’abonnement chez Stripe ; si Stripe ne répond pas, rien n’est supprimé, pour ne jamais laisser un prélèvement sans compte.

## Mesure et tests A/B

Voir [docs/MESURE.md](docs/MESURE.md). Le navigateur envoie une liste fermée d’événements à `/api/mesure` ; ceux qui touchent à l’argent viennent du serveur. Aucun outil extérieur, aucun cookie.

## Hors connexion

Le service worker garde uniquement les fichiers de l’interface, **aucune donnée client**. Seul le compte rendu de visite s’écrit sans réseau : il reste sur l’appareil, est affiché « pas encore synchronisé » et part au retour du réseau.

## Sécurité

- Droits par ligne sur toutes les tables ; aucune lecture possible sans connexion.
- Fichiers privés, ouverts par lien signé de courte durée. Certains documents peuvent être réservés à la direction.
- Jetons d’invitation hachés, à usage unique, liés à une adresse.
- La carte est saisie dans un cadre de Stripe : son numéro ne passe jamais par nos serveurs. Les adresses de Stripe ne sont autorisées que sur la page `/abonnement`.
- Politique de contenu stricte, pas d’HTML injecté, redirections internes uniquement, contenu des formulaires absent des journaux.
- Chaque adresse est rangée dans `src/lib/adresses.ts` : publique, privée ou réservée aux machines. Sans session, une page privée mène à la connexion et une adresse inconnue à la page « introuvable ». Un test refuse qu’un dossier de l’application manque à la liste.
- `/pilotage` répond « page introuvable » à toute personne absente de `platform_admins`, table que l’application ne peut pas modifier.

## RGPD

Export d’un client et de toute l’agence, effacement d’un client (anonymisé s’il figure au registre des mandats, qui doit être conservé), durée de conservation réglable avec liste « À trier », journal des opérations sensibles. Aucune fiche n’est effacée automatiquement.
