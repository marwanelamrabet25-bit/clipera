# Base de données

35 tables, six migrations versionnées dans `supabase/migrations`. Toutes les tables métier portent `organization_id`, avec des clés étrangères composées : un enregistrement ne peut pas pointer vers une autre agence.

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
| Pilotage | `automation_rules` `alert_dismissals` `notifications` `objectives` |
| Assistant | `ai_conversations` `ai_messages` `ai_action_proposals` |
| Traçabilité | `activity_logs` (historique visible) `audit_logs` (opérations sensibles) |

`teams` existe avec ses droits, mais aucun écran ne l'utilise encore.

## Droits

`private.orgs_with(niveau)` renvoie les agences où la personne a le niveau demandé. Toutes les règles s'appuient dessus.

| Niveau | Rôles | Permet |
|---|---|---|
| membre | tous | lire ; clients, agenda, visites, tâches, documents, marketing |
| metier | propriétaire, administrateur, directeur, agent | biens, photos, mandats, estimations, transactions |
| gestion | propriétaire, administrateur, directeur | étapes, statuts, alertes, objectifs ; supprimer les fiches des autres |
| admin | propriétaire, administrateur | équipe, réglages de l'agence, export complet |
| proprietaire | propriétaire | nommer un propriétaire, supprimer l'espace |

## Règles tenues par la base

- **Registre des mandats** : numéro attribué à l'inscription, continu par agence ; numéro, parties, bien et signature deviennent définitifs.
- **Transactions** : le statut (ouvert, gagné, perdu) découle de l'étape, jamais de la saisie.
- **Ventes** : comptées à la date de l'acte, ou au jour de la clôture si l'acte n'était prévu que plus tard.
- **Visites** : créées avec leur rendez-vous ; un compte rendu termine la visite et met à jour le dernier échange.
- **Propriétaire** : il en reste toujours au moins un par agence.

## Fonctions principales

`get_alerts` (alertes et leur raison), `match_buyers` (rapprochement), `global_search`, `org_stats`, `missing_documents`, `appointment_conflicts`, `find_duplicate_contacts`, `save_contact`, `save_transaction`, `reorder_photos`, `erase_contact`, `create_organization`, `delete_organization`, `accept_invitation`, `refresh_notifications`.

Les rappels passent par `pg_cron` toutes les cinq minutes s'il est disponible, sinon à l'ouverture de l'application.

Après une modification : nouvelle migration, `pnpm db:reset`, `pnpm db:types`, `pnpm db:test`.
