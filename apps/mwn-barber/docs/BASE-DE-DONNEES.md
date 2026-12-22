# Base de données (Supabase / Postgres)

Toutes les heures sont stockées en `timestamptz` (UTC) et interprétées en **Europe/Paris**. Les montants sont en **centimes** (`int`).

## Migrations

Les fichiers de `supabase/migrations/` s'appliquent dans l'ordre (voir [SETUP.md](SETUP.md#2-appliquer-les-migrations)).

| Fichier | Contenu |
|---|---|
| `20261221000100_schema.sql` | Types, tables, index, contraintes |
| `20261221000200_functions.sql` | Fonctions internes (`private`) et publiques (RPC), déclencheurs |
| `20261221000300_security.sql` | Activation de la RLS, politiques, droits par colonne, publication temps réel |
| `20261221000400_initial_data.sql` | Paramètres par défaut, « Coupe homme » 10 €, offre de lancement 5 € jusqu'au 4 janvier 2027 inclus |
| `20261221000500_calendar_sync.sql` | Périodes occupées externes, suivi de synchronisation |
| `20261221000600_admin_settings.sql` | Horaires (remplacement complet), contrôle des blocages, statistiques |
| `20261221000700_calendar_admin.sql` | Création et suppression des connexions d'agenda, lien d'abonnement, re-synchronisation |
| `20261221000800_email_retry.sql` | Renvoi d'un e-mail en échec (avec nouveau lien de confirmation si besoin) |

## Tables

| Table | Rôle |
|---|---|
| `settings` | Ligne unique (`id = 1`) avec tous les réglages : nom, e-mail de notification, **adresse du salon (privée)**, délais, déplacements, rappels, conservation des données, lien d'abonnement (empreinte + version chiffrée) |
| `services` | Prestations : nom, durée, prix normal, active ou non. Une seule au départ : « Coupe homme » |
| `promotions` | Prix promotionnel d'une prestation, avec dates de début et de fin et règle d'application (`appointment` = date du rendez-vous, `request` = date de la demande) |
| `opening_hours` | Plages d'ouverture par jour de la semaine (plusieurs plages par jour pour les pauses) |
| `time_blocks` | Périodes bloquées : `block`, `closure`, `vacation` |
| `clients` | Fiches clients : prénom, nom, e-mail, téléphone (E.164), notes, origine |
| `bookings` | Réservations (détail ci-dessous) |
| `booking_events` | Historique de chaque réservation : action, auteur (`admin`, `client`, `system`), détails avant/après |
| `email_outbox` | File d'e-mails : modèle, destinataire, clé d'idempotence unique, statut, tentatives, prochaine tentative, identifiant Resend |
| `email_attempts` | Journal de chaque tentative d'envoi : code HTTP, erreur, identifiant Resend |
| `notifications` | Fil de notifications de l'admin (publié en temps réel) |
| `calendar_connections` | Connexions CalDAV ou ICS : secret **chiffré**, calendrier cible, calendriers « occupés », état et dernière erreur |
| `calendar_event_links` | Correspondance réservation ↔ événement CalDAV (URL de l'objet, ETag) |
| `external_busy` | Périodes occupées importées : **début et fin uniquement**, aucune colonne pour un titre ou un détail |
| `admins` | Comptes Supabase Auth autorisés à administrer |
| `audit_log` | Journal des changements de configuration, secrets retirés |
| `private.rate_limits` | Compteurs de limitation de fréquence (clés hachées) |
| `private.job_state` | Dernière exécution des tâches de maintenance |

### `bookings` en détail

- **Quand** :
  - `starts_at`, `ends_at` ;
  - `blocked_from`, `blocked_until` : plage réellement occupée, temps tampon et trajet inclus. C'est elle que protège la contrainte d'exclusion.
- **Quoi, figé au moment de la réservation** :
  - `service_name`, `duration_minutes` ;
  - `price_cents`, `regular_price_cents`, `travel_fee_cents` ;
  - `price_kind`, `promotion_id`, `promotion_label`.
- **Où** :
  - `location_type` : `salon` ou `home` ;
  - pour un rendez-vous à domicile : `address_line`, `postal_code`, `city`, coordonnées et `distance_km`.
- **Statut** :
  - `status` (`pending`, `accepted`, `confirmed`, `refused`, `cancelled`, `expired`, `completed`) et `source` (`public` ou `manual`) ;
  - horodatages de chaque étape ;
  - motifs de refus et d'annulation, avec qui a annulé.
- **Sécurité** :
  - `confirm_token_hash` : empreinte SHA-256 du lien de confirmation ;
  - `expires_at` : échéance de la demande ou de la confirmation.
- **Coordonnées de la demande** :
  - `contact_email`, `contact_phone` : remplis seulement quand ils diffèrent de la fiche client (client déjà connu qui utilise une autre adresse ou un autre numéro) ;
  - ils sont prioritaires sur la fiche pour tous les e-mails de la réservation et pour le suivi ;
  - effacés avec le reste lors de l'anonymisation.
- **Divers** :
  - `client_comment`, `internal_note` (jamais envoyée au client) ;
  - `reminder_sent_at`, `calendar_sync_needed`, `anonymized_at`.

Contraintes notables :

- `bookings_no_overlap` : `exclude using gist (tstzrange(blocked_from, blocked_until) with &&)` pour les statuts actifs (`pending`, `accepted`, `confirmed`, `completed`). Une double réservation est impossible, même en écriture directe.
- Une adresse complète est obligatoire pour un rendez-vous à domicile, sauf si la réservation est anonymisée.

## Fonctions (RPC)

**Publiques, réservées au serveur** (`service_role`, appelées par les actions serveur) :

- `create_public_booking` : vérifications, prix, fiche client, statut `pending`, historique, notification et e-mails en file ;
- `confirm_booking` : lien à usage unique ;
- `client_cancel_booking` : dans le délai autorisé ;
- `busy_ranges` : plages occupées pour le calcul des créneaux, sans aucun détail ;
- `check_rate_limit` ;
- `claim_emails` : prise d'un lot d'e-mails, `for update skip locked` ;
- `replace_external_busy`, `mark_calendar_synced` ;
- `run_maintenance` : expirations, rappels, purge RGPD.

**Administration** (rôle `authenticated` ; chacune commence par `private.assert_admin()`) :

- `admin_accept_booking`, `admin_refuse_booking`, `admin_cancel_booking`, `admin_complete_booking`, `admin_reopen_booking` ;
- `admin_update_booking` : modification ou déplacement, changements tracés, e-mail au choix ;
- `admin_create_booking` : rendez-vous manuel ;
- `admin_resend_confirmation`, `admin_retry_email` ;
- `admin_link_booking_client`, `admin_merge_clients` : rattachement et fusion **sur décision du barbier** ; jamais automatiques entre fiches existantes ;
- `admin_delete_client` : effacement RGPD, réservations anonymisées ;
- `admin_set_opening_hours`, `admin_stats`, `admin_bookings_in_range` ;
- `admin_create_calendar_connection`, `admin_delete_calendar_connection`, `admin_set_ics_feed`, `admin_flag_calendar_resync`.

**Internes** (schéma `private`, non exposé, non exécutable par les rôles de l'API) :

- `is_admin`, `assert_admin` ;
- `find_conflict`, `within_opening_hours`, `price_for` ;
- `match_or_create_client` : réutilise une fiche si prénom + nom identiques **et** même e-mail ou même téléphone ; sinon crée une nouvelle fiche. Une fiche existante n'est jamais modifiée par une demande publique (seules les coordonnées manquantes sont complétées) ;
- `booking_email` : adresse des e-mails d'une réservation (`contact_email`, sinon celle de la fiche) ;
- `enqueue_email`, `expire_stale`, `notify`, `log_event` ;
- `new_reference`, `new_token`, `hash_token` ;
- déclencheurs d'audit et de mise à jour.

Toutes les fonctions `security definer` fixent `search_path = ''` et qualifient chaque objet.

## Règles d'accès (RLS)

La RLS est activée sur toutes les tables.

| Rôle | Droits |
|---|---|
| `anon` | **Aucun** : aucune table, aucune fonction |
| `authenticated` non admin | Ne voit rien, ne peut rien faire (vérifié par les tests) |
| `authenticated` admin | Lecture via `private.is_admin()`. Écriture directe seulement sur la configuration : paramètres, prestations, promotions, horaires, blocages, fiches clients, état « lu » des notifications. **Réservations, e-mails et historique : lecture seule**, toute modification passe par les fonctions `admin_*` |
| `service_role` | Utilisé uniquement côté serveur (Next.js) |

Droits par colonne :

- `calendar_connections.secret_encrypted` et le jeton chiffré du lien d'abonnement **ne sont lisibles par aucun rôle de l'API**, pas même l'admin ;
- seules les colonnes de configuration autorisées sont modifiables.

## Temps réel

La publication `supabase_realtime` contient `notifications` et `bookings`. L'admin s'abonne aux insertions de `notifications`.
