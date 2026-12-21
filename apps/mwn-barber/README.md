# MWN BARBER

Application web de prise et de gestion de rendez-vous pour MWN BARBER, barbier indépendant pour hommes à Pierrefontaine-les-Varans (Doubs).

- **Espace client public** : on réserve en quelques secondes, sans compte (`/reserver`). Seuls les créneaux réellement libres sont proposés. Une demande n'est jamais confirmée avant la validation du barbier.
- **Espace d'administration privé** (`/admin`), pensé d'abord pour l'iPhone, avec les sections suivantes :
  - Tableau de bord, Réservations, Calendrier (jour, semaine, mois) et Clients ;
  - Disponibilités, Prestations et tarifs, Notifications et Statistiques ;
  - Calendriers connectés (iCloud et lien d'abonnement) et Paramètres.

La racine du site redirige vers `/reserver` : il n'y a pas de page vitrine.

## Pile technique

Next.js 16 (App Router), React 19, TypeScript strict et Tailwind CSS 4. Les données, l'authentification et le temps réel reposent sur Supabase (Postgres, Auth, Realtime). Les e-mails passent par Resend. L'hébergement prévu est Vercel.

| Où | Quoi |
|---|---|
| `src/app/reserver`, `src/app/reservation/*` | Parcours public : demande, suivi, confirmation |
| `src/app/admin/(app)/*` | Pages d'administration |
| `src/app/admin/actions/*` | Actions serveur de l'administration (toujours via des fonctions SQL contrôlées) |
| `src/app/api/*` | Créneaux disponibles, tâche planifiée, lien d'abonnement d'agenda |
| `src/lib/*` | Créneaux, tarifs, e-mails, agendas, sécurité, fuseau horaire |
| `supabase/migrations/*` | Schéma, règles d'accès (RLS), fonctions, données initiales |
| `tests/*` | Tests unitaires, base de données, intégration, bout en bout |
| `scripts/*` | Création du compte admin, pile locale sans Docker, icônes |

## Démarrage rapide (développement)

```bash
pnpm install
cp .env.example .env.local      # puis renseigner les valeurs
pnpm dev                         # http://localhost:3000/reserver
```

La base doit d'abord exister, avec les migrations appliquées et un compte administrateur créé. Toute la procédure est dans [docs/SETUP.md](docs/SETUP.md).

## Documentation

| Document | Contenu |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | Supabase, migrations, compte administrateur, premier paramétrage, développement local |
| [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md) | Mise en ligne sur Vercel, variables d'environnement, tâche planifiée, domaine |
| [docs/EMAILS.md](docs/EMAILS.md) | Resend, domaine d'envoi, modèles, file d'envoi et nouvelles tentatives |
| [docs/CALENDRIER-APPLE.md](docs/CALENDRIER-APPLE.md) | Connexion iCloud (CalDAV), import ICS, lien d'abonnement |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Organisation du code, sécurité, flux d'une réservation |
| [docs/BASE-DE-DONNEES.md](docs/BASE-DE-DONNEES.md) | Tables, fonctions, règles d'accès, migrations |
| [docs/DESIGN.md](docs/DESIGN.md) | Design system : couleurs, typographie, composants, logo |
| [docs/TESTS.md](docs/TESTS.md) | Rapport de tests : ce qui a été vérifié, comment, et les limites |

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Développement, compilation, serveur de production |
| `pnpm lint` / `pnpm typecheck` | ESLint (règles React Compiler incluses) et TypeScript |
| `pnpm test:unit` | Tests unitaires, sans base |
| `pnpm test:db` | Tests de la base (`MWN_TEST_DB_URL` requis, voir docs/TESTS.md) |
| `pnpm test:e2e` | Tests de bout en bout Playwright (pile locale requise) |
| `pnpm admin:create <email>` | Crée ou promeut le compte administrateur |
| `pnpm local:stack` | Pile locale « type Supabase » sans Docker |

## Limites connues

Elles sont détaillées dans [docs/TESTS.md](docs/TESTS.md#limites-et-points-non-vérifiés). Les principales :

- **iCloud** : la connexion CalDAV a été testée contre un serveur CalDAV local (Radicale), **pas contre un vrai compte Apple**. Elle doit être validée avec le compte du barbier avant d'être considérée comme fonctionnelle.
- **Temps réel** : la mise à jour instantanée de l'admin (Supabase Realtime) n'a pas pu être testée localement. Une actualisation périodique prend le relais.
- **Mentions légales** : l'identité de l'exploitant (nom, statut, SIRET, contact) et celle de l'hébergeur doivent être complétées par le propriétaire.
