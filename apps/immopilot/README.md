# IMMOPILOT

**The intelligent real estate workspace.** Toute votre activité immobilière. Un seul espace.

Logiciel de travail pour agences immobilières françaises : clients, biens, mandats, agenda, visites, transactions, tâches, documents, marketing, statistiques et un assistant qui prépare les actions sans jamais les enregistrer seul.

Il n'y a pas de site vitrine : sans session, l'application ouvre la connexion ; avec une session, le tableau de bord.

## Démarrer en local

Prérequis : Node 22, pnpm, Docker.

```bash
cd apps/immopilot
pnpm install
pnpm db:start                 # base, comptes, fichiers et boîte mail de test
cp .env.example .env.local    # puis recopier l'adresse et les clés affichées par db:start
pnpm dev                      # http://127.0.0.1:3100
```

Les emails envoyés en local (invitation, mot de passe) arrivent sur http://127.0.0.1:54324.

### Données de démonstration

```bash
DEMO_PASSWORD="un-mot-de-passe" pnpm seed:demo
```

Crée une agence fictive et trois comptes (`camille.demo@example.com` propriétaire, `alix.demo@…` agent, `sacha.demo@…` assistant). Le script refuse toute base qui n'est pas locale. Le relancer remplace la démonstration précédente.

## Vérifier

| Commande | Contenu |
|---|---|
| `pnpm lint` · `pnpm typecheck` | Règles de code et types |
| `pnpm test` | 9 tests unitaires : dates de Paris, téléphones, textes d'annonce |
| `pnpm db:test` | 15 tests sur la vraie base : isolation, rôles, registre, RGPD, statistiques |
| `pnpm test:e2e` | 53 tests dans un vrai navigateur, application et démonstration lancées. Les 6 de `passerelle` demandent une seconde application (voir l’en-tête du fichier) |

Les tests de l'assistant utilisent un faux serveur de modèle, à lancer à la place de l'API : voir [ENVIRONMENT.md](ENVIRONMENT.md#tester-lassistant-sans-clé).

## Documentation

- [PROGRESS.md](PROGRESS.md) : ce qui fonctionne, ce qui n'est pas vérifié, ce qui reste
- [ARCHITECTURE.md](ARCHITECTURE.md) : organisation du code, assistant, voix, sécurité
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) : tables, règles et fonctions
- [ENVIRONMENT.md](ENVIRONMENT.md) : variables et mise en ligne
- [PROJECT_PLAN.md](PROJECT_PLAN.md) : phases et suite

Cette application partage le dépôt avec Clipera, mais n'en dépend pas : elle a ses dépendances, sa base et ses migrations.
