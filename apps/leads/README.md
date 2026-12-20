# WEB LEADS INTELLIGENCE

Espace privé de prospection B2B de **Web Pro Agency** : recherche d'entreprises partout en France à partir de sources
officielles et ouvertes, fiches enrichies et sourcées, scoring commercial expliqué, CRM (statuts, pipeline, journal,
relances, calendrier), listes, assistant IA et exports.

**Pas de page vitrine** : l'URL ouvre directement `/dashboard` si vous êtes connecté, sinon `/login`.

---

## Pages

| Route | Rôle |
|---|---|
| `/` | Redirection : `/dashboard` (connecté) ou `/login` |
| `/login` | Connexion (mot de passe ou lien magique). Aucune inscription publique |
| `/dashboard` | Indicateurs réels, activité, relances du jour, dernières recherches |
| `/search` | Recherche multi-sources : zone (ville, CP, département, région, rayon, adresse, zone dessinée, France), secteurs, filtres, langage naturel (IA) |
| `/research-history` | Historique des recherches et recherches enregistrées (relancer, renommer) |
| `/prospects` · `/prospects/[id]` | Base d'entreprises (tableau, filtres, carte, actions groupées) · fiche complète (aperçu, contact, présence numérique, commercial, IA) |
| `/lists` · `/lists/[id]` | Listes de prospection |
| `/pipeline` | Kanban par statut (glisser-déposer) ou tableau |
| `/follow-ups` · `/calendar` | Relances (aujourd'hui, en retard, à venir, faites) · calendrier |
| `/activities` | Journal de toutes les interactions |
| `/ai-assistant` | Assistant « WEB LEADS AI » |
| `/favorites` · `/analytics` | Favoris · analyses (conversion, canaux, scores, sources) |
| `/settings` | Profil expéditeur, statuts, intégrations et santé des sources, données/RGPD, sécurité |

## Démarrage local

```bash
cd apps/leads
pnpm install
cp .env.example .env.local      # renseignez l'URL et la clé publiable Supabase
pnpm dev                        # http://localhost:3000
```

## Mise en service (à faire une fois)

### 1. Base de données Supabase

Le projet Supabase `web-leads` a été créé et les 5 migrations de `supabase/migrations/` y sont appliquées
(schéma, sécurité/RLS, logique CRM, moteur de recherche, statistiques). Pour un autre projet, appliquez-les dans l'ordre
(SQL Editor ou `supabase db push`).

### 2. Autoriser votre e-mail (administrateur unique)

L'accès est refusé à tout compte absent de la liste autorisée, même s'il parvient à se connecter. Dans
*Supabase › SQL Editor* :

```sql
insert into private.allowed_emails (email) values ('vous@votre-agence.fr');
```

Puis créez votre compte dans *Authentication › Users › Add user › Create new user* (même e-mail, mot de passe fort,
« Auto Confirm User » coché).

### 3. Réglages d'authentification Supabase

Dans *Authentication › Sign In / Providers* et *URL Configuration* :

- **Désactivez les inscriptions** (*Allow new users to sign up* = off). L'application n'appelle jamais l'inscription et la
  liste autorisée bloque tout compte inconnu, mais fermer l'inscription évite les comptes parasites.
- **Site URL** : l'URL de production (ex. `https://leads.votre-agence.fr`).
- **Redirect URLs** : `https://leads.votre-agence.fr/auth/callback` (et `http://localhost:3000/auth/callback` en local)
  — nécessaire pour le lien magique.
- Recommandé : activer la protection contre les mots de passe compromis et une longueur minimale de 12 caractères.

### 4. Assistant IA (facultatif)

Sans clé, tout fonctionne sauf l'analyse IA et la recherche en langage naturel ; les messages sont générés à partir de
modèles rédigés (clairement indiqués comme tels).

1. Créez une clé sur **console.anthropic.com › Settings › API Keys**.
2. Ajoutez `ANTHROPIC_API_KEY` aux variables d'environnement **serveur** (Vercel › Project › Settings › Environment
   Variables), sans préfixe `NEXT_PUBLIC_`, puis redéployez.
3. *Paramètres › Intégrations › Assistant IA › Tester* vérifie la clé avec une seule petite requête.

Modèle par défaut : `claude-opus-5-5` (`AI_MODEL` pour en changer, `AI_EFFORT` = low/medium/high). Le **repli serveur
automatique** d'Anthropic est activé : si le modèle décline une requête, l'API la rejoue sur un modèle de repli et
l'outil l'indique. Autres fournisseurs : `AI_PROVIDER=openai` ou `openai-compatible` (+ `AI_API_KEY`, `AI_MODEL`,
`AI_BASE_URL`).

### 5. Déploiement Vercel

- *Add New › Project* › dépôt `clipera`, **Root Directory = `apps/leads`** (framework Next.js détecté).
- Variables : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, puis facultativement
  `ANTHROPIC_API_KEY`, `ADMIN_EMAILS`, `LEADS_USER_AGENT` (voir `.env.example`).
- Ajoutez l'URL de production dans les *Redirect URLs* Supabase (étape 3).

## Sources de données

Voir **[docs/SOURCES.md](docs/SOURCES.md)** : SIRENE (API Recherche d'entreprises), OpenStreetMap (Overpass), API Géo,
géocodeur IGN, sites officiels (robots.txt respecté), conditions d'utilisation, quotas et état de vérification.
Aucune source ne nécessite de clé, sauf l'IA.

## Moteur de recherche

Une recherche est un **travail persistant** découpé en tâches (zone × source × page). Le navigateur fait avancer le
travail tour par tour (`/api/search/jobs/[id]/tick`, durée bornée par appel) : on peut fermer la page et reprendre plus
tard. Pagination, découpage géographique, cache, déduplication, reprise sur erreur avec temporisation exponentielle,
respect des `Retry-After`, plafond de résultats et suivi des quotas par source. États : *En attente, En cours, Partielle,
Terminée, Interrompue, En erreur*. L'échec d'une source n'efface pas les résultats des autres : la recherche est alors
marquée *Partielle* et l'erreur est affichée par source.

Rapprochement d'identité : SIRET, puis téléphone/domaine/adresse + nom ; **jamais sur le nom seul**. Les doublons
probables sont proposés à la fusion manuelle sur la fiche.

## Sécurité et confidentialité

- Application privée, un seul administrateur en V1, aucune inscription publique.
- Session Supabase en cookies `httpOnly` ; jeton vérifié à chaque requête (`src/proxy.ts`), appartenance vérifiée
  côté serveur dans chaque page et chaque route API (`src/server/auth.ts`), et **RLS** sur toutes les tables.
- Aucune clé secrète côté client ; aucune clé `service_role` utilisée ; clés jamais journalisées.
- Journal d'audit en ajout seul ; liste d'opposition ; statut « Ne plus contacter » qui annule et interdit les relances
  (contraintes en base) ; effacement RGPD ; purge selon la durée de conservation.
- Aucun envoi automatique : l'outil prépare les messages, vous les envoyez vous-même puis les marquez « envoyés ».

## Tests

```bash
pnpm test        # tests unitaires (normalisation, rapprochement, fusion, scoring, analyse de site, messages, planification, statut des recherches)
pnpm test:db     # migrations + RLS + logique CRM sur un PostgreSQL 16 local jetable (stub du schéma auth Supabase)
pnpm lint && pnpm typecheck
pnpm build
pnpm e2e         # scénarios de bout en bout (Playwright) — voir e2e/README.md
```

## État de cette version (honnête)

- **Vérifié** : lint, typage, build de production ; 102 tests unitaires ; 33 tests SQL (schéma, RLS, logique CRM) ;
  **12/12 scénarios de bout en bout** contre le vrai projet Supabase avec de vraies données SIRENE (voir
  [e2e/README.md](e2e/README.md)).
- **Vérifié en réel** : API Recherche d'entreprises (SIRENE), tuiles OpenStreetMap, authentification et RLS Supabase.
  Le géocodeur IGN répond (requête de test), mais la recherche par adresse n'a pas été jouée de bout en bout.
- **Pas encore vérifié en réel** (injoignables depuis l'environnement de développement, pas depuis Vercel a priori) :
  **API Géo** (autocomplétion des communes, résolution des codes postaux) et **Overpass/OpenStreetMap**. Leurs
  connecteurs suivent la documentation publique et sont testés hors ligne ; à la première recherche en production,
  *Paramètres › Intégrations* indiquera leur état réel. En cas d'échec, la recherche est marquée *Partielle* avec la cause
  et les résultats SIRENE restent affichés (vérifié, scénario 12).
- **Assistant IA** : code complet, non exercé faute de clé (le mode « modèles » a été vérifié).
- **Non inclus** : envoi d'e-mails/messages (volontairement), multi-utilisateurs, facturation.
