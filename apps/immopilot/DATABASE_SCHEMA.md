# Base de données

41 tables, neuf migrations versionnées dans `supabase/migrations`. Toutes les tables métier portent `organization_id`, avec des clés étrangères composées : un enregistrement ne peut pas pointer vers une autre agence.

## Tables

| Domaine | Tables |
|---|---|
| Comptes | `organizations` `profiles` `organization_members` `invitations` `teams` |
| Clients | `contacts` `contact_roles` `buyer_criteria` `communications` |
| Biens | `properties` `property_photos` `property_statuses` `estimations` |
| Mandats | `mandates` `mandate_counters` |
| Activité | `appointments` `visits` `visit_reports` `tasks` |
| Ventes | `transactions` `transaction_parties` `pipeline_stages` |
| Documents et textes | `documents` `document_requirements` `marketing_contents` `message_templates` |
| Suivi | `automation_rules` `alert_dismissals` `notifications` `objectives` |
| Traçabilité | `activity_logs` (historique visible) `audit_logs` (opérations sensibles) |
| Abonnement | `subscriptions` `trial_uses` `stripe_events` `sent_emails` |
| Pilotage de PILOT IMMO | `events` (mesure) `platform_admins` |
| Conservées sans usage | `ai_conversations` `ai_messages` `ai_action_proposals` |

- `teams` existe avec ses droits, mais aucun écran ne l’utilise encore.
- Les trois tables `ai_*` viennent de l’ancien assistant. Leur contenu a été gardé, l’application ne peut plus ni les lire ni y écrire. Elles se vident avec la suppression de l’espace ou du compte. Pour les retirer un jour, une migration suffira, après accord des personnes concernées.

## Droits

`private.orgs_with(niveau)` renvoie les agences où la personne a le niveau demandé. Toutes les règles s’appuient dessus.

| Niveau | Rôles | Permet |
|---|---|---|
| membre | tous | lire ; clients, agenda, visites, tâches, documents, annonces |
| metier | propriétaire, administrateur, directeur, agent | biens, photos, mandats, estimations, ventes |
| gestion | propriétaire, administrateur, directeur | étapes, statuts, alertes, objectifs ; supprimer les fiches des autres |
| admin | propriétaire, administrateur | équipe, réglages de l’agence, export complet |
| proprietaire | propriétaire | abonnement, nommer un propriétaire, supprimer l’espace |

`private.open_orgs()` renvoie les agences dont l’accès est ouvert. Des règles **restrictives** s’ajoutent aux précédentes sur 24 tables et sur les fichiers : sans accès ouvert, plus d’ajout ni de modification. La lecture, l’export et la suppression restent possibles.

Cinq tables n’ont aucune règle, volontairement : `mandate_counters`, `trial_uses`, `stripe_events`, `sent_emails` et `events` ne sont accessibles qu’au serveur.

## Règles tenues par la base

- **Registre des mandats** : numéro attribué à l’inscription, continu par agence ; numéro, parties, bien et signature deviennent définitifs.
- **Ventes** : le statut (ouvert, gagné, perdu) découle de l’étape, jamais de la saisie. Une vente compte à la date de l’acte, ou au jour de la clôture si l’acte n’était prévu que plus tard.
- **Visites** : créées avec leur rendez-vous ; un compte rendu termine la visite et met à jour le dernier échange.
- **Propriétaire** : il en reste toujours au moins un par agence.
- **Abonnement** : écrit seulement par `sync_subscription`, appelée par le serveur après lecture chez Stripe. La lecture la plus récente l’emporte. Les membres voient l’état de leur abonnement, pas ses identifiants Stripe.
- **Essai** : une trace par personne et par espace, qui survit à la suppression de l’espace.
- **Accès offert** : `offered` à vrai et `access_until` à `infinity`. Les espaces créés avant la mise en vente l’ont reçu par la migration `20261227000200`.

## Fonctions principales

| Domaine | Fonctions |
|---|---|
| Métier | `get_alerts` (alertes et leur raison) `match_buyers` (rapprochement) `global_search` `org_stats` `missing_documents` `appointment_conflicts` `find_duplicate_contacts` `next_property_reference` `save_contact` `save_transaction` `reorder_photos` `refresh_notifications` |
| Comptes et RGPD | `create_organization` `delete_organization` `accept_invitation` `invitation_preview` `erase_contact` `log_export` |
| Serveur seulement | `sync_subscription` `claim_stripe_event` `claim_email` `measure_summary` |

Les rappels de rendez-vous passent par `pg_cron` toutes les cinq minutes s’il est disponible, sinon à l’ouverture de l’application. Ils s’arrêtent avec l’accès.

Après une modification : nouvelle migration, `pnpm db:reset`, `pnpm db:types`, `pnpm db:test`. Ne jamais modifier une migration déjà appliquée en production.
