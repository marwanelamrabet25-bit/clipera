# PILOT IMMO

**Toute votre activité immobilière. Un seul espace.**

Logiciel de travail pour agents immobiliers, négociateurs et petites agences : clients, biens, mandats, agenda, visites, ventes, tâches, documents et statistiques. Une seule offre, 30 jours gratuits, puis 19,90 € par mois ou 149,90 € par an pour toute l’agence.

Le dépôt contient le site public, le parcours d’inscription et de paiement, et l’application.

## Par où commencer

| Je veux… | Lire |
|---|---|
| Ouvrir les inscriptions et encaisser | [docs/MISE_EN_SERVICE.md](docs/MISE_EN_SERVICE.md) |
| Savoir ce qui marche, ce qui n’est pas vérifié, ce qui n’existe pas | [PROGRESS.md](PROGRESS.md) |
| Suivre les visites, les essais et les abonnés | [docs/MESURE.md](docs/MESURE.md) |
| Être trouvé sur Google | [docs/REFERENCEMENT.md](docs/REFERENCEMENT.md) |
| Écrire un article | [docs/STRATEGIE_EDITORIALE.md](docs/STRATEGIE_EDITORIALE.md) |
| Comprendre les choix commerciaux et les textes | [docs/STRATEGIE_COMMERCIALE.md](docs/STRATEGIE_COMMERCIALE.md) |
| Reprendre le code | [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [ENVIRONMENT.md](ENVIRONMENT.md) |
| Voir la suite proposée | [PROJECT_PLAN.md](PROJECT_PLAN.md) |

## Démarrer en local

Prérequis : Node 22, pnpm, Docker.

```bash
cd apps/immopilot
pnpm install
pnpm db:start                 # base, comptes, fichiers et boîte mail de test
cp .env.example .env.local    # puis recopier l’adresse et les clés affichées par db:start
pnpm dev                      # http://127.0.0.1:3100
```

Les emails envoyés en local arrivent sur http://127.0.0.1:54324. Sans réglages Stripe, le site et l’application fonctionnent, et les inscriptions restent fermées.

### Données de démonstration

```bash
DEMO_PASSWORD="un-mot-de-passe" pnpm seed:demo
```

Crée une agence fictive et trois comptes : `camille.demo@example.com` propriétaire, `alix.demo@example.com` agent, `sacha.demo@example.com` assistant commercial. Le script refuse toute base qui n’est pas locale. Le relancer remplace la démonstration précédente.

## Vérifier

| Commande | Contenu |
|---|---|
| `pnpm lint` et `pnpm typecheck` | Règles de code et types |
| `pnpm test` | 22 tests de calcul : dates de Paris, accès, emails, montants, règle des tests A/B, adresses publiques et privées |
| `pnpm db:test` | 22 tests sur la base : séparation des agences, rôles, registre, lecture seule, abonnements, mesure |
| `pnpm test:e2e` | 63 parcours dans un vrai navigateur, sur ordinateur et téléphone simulé |

Les parcours demandent l’application construite et lancée, la démonstration chargée et les réglages de test décrits dans [ENVIRONMENT.md](ENVIRONMENT.md#lancer-les-parcours). Le paiement y passe par un faux Stripe installé sur la machine : aucun appel ne part vers l’extérieur.

## Bon à savoir

- Le logiciel s’est d’abord appelé IMMOPILOT. Le dossier, le projet Vercel et la base Supabase gardent ce nom : les renommer n’apporterait rien et casserait des liens.
- Cette application partage le dépôt avec Clipera, mais n’en dépend pas : elle a ses dépendances, sa base et ses migrations.
