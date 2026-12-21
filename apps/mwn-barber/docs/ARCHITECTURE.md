# Architecture

## Vue d'ensemble

```
 Navigateur (client ou barbier)
        │  HTTPS
        ▼
 Next.js 16 sur Vercel ───────────► Resend (e-mails)
  • pages serveur (React 19)  ────► iCloud / CalDAV, liens ICS
  • actions serveur           ────► Géoplateforme IGN (géocodage des adresses à domicile)
  • /api/disponibilites, /api/cron/tick, /api/calendar/feed
        │  appels de fonctions SQL (RPC) via l'API Supabase
        ▼
 Supabase : Postgres (RLS, fonctions, contraintes) · Auth · Realtime
```

Principe directeur : **les règles métier vivent dans la base**. Disponibilité, conflits, prix, transitions de statut, file d'e-mails et journalisation sont faits par des fonctions SQL transactionnelles.

Next.js valide les saisies, applique les limites de fréquence, rend les pages et dialogue avec les services externes. Même un appel direct à l'API ne peut donc pas contourner une règle.

## Deux portes d'entrée, deux niveaux de droits

| | Espace public | Espace d'administration |
|---|---|---|
| Identité | Aucune (pas de compte client) | Session Supabase Auth (cookies, `@supabase/ssr`) + présence dans la table `admins` |
| Accès à la base | **Jamais depuis le navigateur.** Les actions serveur appellent 3 fonctions `service_role` : `create_public_booking`, `confirm_booking`, `client_cancel_booking` | Fonctions `admin_*`, qui commencent toutes par `private.assert_admin()` |
| Lecture | Uniquement la liste des créneaux libres (`/api/disponibilites`) et la réservation désignée par un lien signé | Lecture via RLS (`private.is_admin()`) ; **aucune écriture directe dans les tables** |
| Protection | Limites par IP, piège à robots, jeton de formulaire signé, limite de demandes actives par personne | `proxy.ts` (redirection vers `/admin/login`), `requireAdmin()` dans chaque page et action, limites de tentatives de connexion |

Le rôle `anon` n'a accès à aucune table ni fonction. Les fonctions internes sont dans le schéma `private`, non exposé par l'API.

## Cycle de vie d'une réservation

```
            (demande en ligne)                (lien dans l'e-mail)
  ──► pending ──── Accepter ────► accepted ──── Confirmer ────► confirmed ──── Marquer terminé ──► completed
        │                            │                             │
        ├── Refuser ─► refused       ├── délai dépassé ─► expired  ├── Annuler (barbier ou client) ─► cancelled
        ├── délai dépassé ─► expired └── Annuler ─► cancelled      └── Modifier / Déplacer (client prévenu)
        └── Annuler ─► cancelled
```

- **Rien n'est confirmé sans le barbier.** Une demande en ligne est toujours `pending`. Le client ne voit « confirmé » qu'après l'acceptation du barbier **et** sa propre confirmation.
- Rendez-vous **manuel** : `confirmed` par défaut. Il peut aussi être `accepted` (le client reçoit alors le lien de confirmation) ou `completed` (pour saisir après coup un rendez-vous déjà passé). Il porte la mention « Manuel ».
- **Chaque changement est tracé** dans `booking_events` (qui, quand, avant/après), et le client est prévenu quand c'est pertinent. Une modification n'est jamais silencieuse : l'historique la montre toujours, avec la mention « Client non prévenu par e-mail » si le barbier a choisi de ne pas envoyer d'e-mail.
- **Expiration** : une demande sans réponse dans le délai fixé (48 h par défaut) ou une acceptation non confirmée à temps (24 h par défaut) expire. Le créneau est alors libéré et le client prévenu. L'expiration est appliquée à chaque opération et par la tâche planifiée.

## Créneaux disponibles et double réservation

`src/lib/slots.ts` calcule les créneaux en heure de Paris (`date-fns-tz`, changements d'heure gérés et testés) à partir de :

- les horaires d'ouverture, avec plusieurs plages par jour pour les pauses ;
- le pas des créneaux, le délai minimum avant un rendez-vous et la limite de réservation à l'avance ;
- les rendez-vous actifs, **temps tampon entre clients inclus** et, à domicile, **temps de trajet** inclus ;
- les périodes bloquées et les périodes occupées importées des agendas, qui ne contiennent aucun détail.

Seuls les créneaux libres sont envoyés au navigateur. Au moment de l'envoi, la base revérifie tout. Trois protections se superposent :

1. **verrou consultatif** pendant la vérification ;
2. **recherche de conflit** (`private.find_conflict`) : rendez-vous, blocages, agendas externes et horaires ;
3. **contrainte d'exclusion** Postgres sur les plages `[blocked_from, blocked_until)` des réservations actives. Même une écriture directe ne peut pas créer de chevauchement ; un test lance 8 demandes simultanées sur le même créneau et une seule passe.

## Prix

- `private.price_for` choisit le prix au moment de la demande : le prix normal, ou celui de la promotion active, selon la date du **rendez-vous** ou celle de la **demande**, réglable par promotion.
- Le prix est **enregistré sur la réservation** (`price_cents`, `travel_fee_cents`) et ne change plus. Changer un tarif ou la fin d'une offre n'affecte pas les réservations existantes.
- Le barbier peut changer le prix d'une réservation précise, et ce changement est tracé.

## Confidentialité

- **Adresse du salon** : stockée dans `settings.salon_address`, illisible par le rôle public. Elle n'apparaît que dans les e-mails et pages d'un rendez-vous **confirmé**, ce qui est vérifié par les tests unitaires et de bout en bout. Avant cela, seul « Pierrefontaine-les-Varans · Doubs » est affiché.
- **Isolation entre clients** : il n'existe aucun espace client listant des réservations. Chaque lien ne donne accès qu'à une seule réservation :
  - le lien de suivi est signé par HMAC ;
  - le lien de confirmation est aléatoire (32 octets), à usage unique et expirant. Seule son empreinte SHA-256 est stockée, et il est retiré de la file d'e-mails après l'envoi.
- **Agendas personnels** : seules les heures d'occupation sont importées, jamais exposées publiquement.
- **Secrets** (mot de passe d'agenda, liens ICS) chiffrés en AES-256-GCM ; colonnes illisibles même par la session admin.
- **IP** : seule une empreinte salée est utilisée, pour les limites de fréquence.
- **RGPD** : durée de conservation réglable (36 mois par défaut) avec purge automatique. L'effacement d'un client anonymise ses réservations, qui restent dans les statistiques sans données personnelles.
- **Journal d'audit** (`audit_log`) sur la configuration (paramètres, prestations, promotions, horaires, blocages, agendas, administrateurs), sans aucun secret.

## Traitements de fond

`src/lib/jobs.ts` regroupe deux mécanismes :

- `kick()` s'exécute via `after()` juste après la réponse : il vide la file d'e-mails et recopie les changements dans l'agenda connecté ;
- `runTick()` s'exécute par `/api/cron/tick`, toutes les 15 minutes : maintenance SQL (expirations, rappels, purge), nouvelles tentatives d'e-mails, synchronisation des agendas.

Détails : [EMAILS.md](EMAILS.md), [CALENDRIER-APPLE.md](CALENDRIER-APPLE.md), [DEPLOIEMENT.md](DEPLOIEMENT.md).

## Temps réel dans l'administration

`LiveUpdates` s'abonne aux insertions dans `notifications` via Supabase Realtime : nouvelle demande, confirmation, annulation, échec d'envoi. Il affiche une notification et rafraîchit la page.

Filet de sécurité : une vérification toutes les 60 s et au retour sur l'application. Sur iPhone, la connexion temps réel est coupée en veille.

## Organisation du code

```
src/
  app/
    page.tsx                  → redirection vers /reserver (pas de vitrine)
    reserver/                 → parcours de réservation (page + action serveur)
    reservation/suivi|confirmation/ → pages publiques par lien sécurisé
    confidentialite/          → informations RGPD
    admin/(auth)/login        → connexion
    admin/(app)/*             → pages d'administration (layout commun, navigation)
    admin/actions/*           → actions serveur de l'admin (validation zod → RPC)
    api/                      → créneaux, tâche planifiée, abonnement ICS
  components/
    ui/                       → design system (boutons, champs, cartes, fenêtres, badges…)
    admin/, booking/, public/ → écrans
  lib/
    slots.ts, availability.ts → calcul des créneaux
    offer.ts                  → tarif affiché (offre de lancement)
    email/                    → modèles, file, client Resend
    calendar/                 → CalDAV, ICS (lecture/écriture), synchronisation
    supabase/                 → clients serveur, navigateur, service, proxy
    tokens.ts, crypto.ts, rate-limit.ts → sécurité
    time.ts, format.ts, phone.ts, geo.ts, travel.ts, holidays.ts
  proxy.ts                    → protection de /admin
supabase/migrations/          → schéma et fonctions (voir BASE-DE-DONNEES.md)
```
