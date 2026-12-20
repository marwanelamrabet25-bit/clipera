# WEB LEADS INTELLIGENCE

Espace privé de prospection B2B de **Web Pro Agency** : recherche d'entreprises partout en France à partir de sources
officielles et ouvertes, fiches enrichies et sourcées, scoring commercial expliqué, CRM (statuts, pipeline, journal,
relances, calendrier), listes, assistant IA et exports.

**Pas de page vitrine** : l'URL ouvre directement `/dashboard` si vous êtes connecté, sinon `/login`.

**Production** : https://web-leads-clipera1.vercel.app (projet Vercel `web-leads`, équipe Clipera, fonctions en région
Paris `cdg1`, base Supabase `web-leads` en `eu-west-3` Paris).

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

### 1. Base de données Supabase — fait

Le projet Supabase `web-leads` existe et les 6 migrations de `supabase/migrations/` y sont appliquées (schéma,
sécurité/RLS, logique CRM, moteur de recherche, statistiques, fermeture des inscriptions). Pour un autre projet,
appliquez-les dans l'ordre (SQL Editor ou `supabase db push`).

### 2. Compte administrateur — fait

Le compte administrateur unique est créé et confirmé, et son adresse figure dans `private.allowed_emails`. Changez le
mot de passe provisoire dans **Paramètres › Sécurité** (12 caractères minimum).

**Les inscriptions sont fermées dans la base** (migration 0600) : la création d'un compte échoue pour toute adresse
absente de `private.allowed_emails`, y compris par l'API d'inscription publique (vérifié en production). Tout compte
qui ne figure pas sur cette liste est aussi refusé à l'accès (API 403). Pour autoriser une autre personne plus tard,
ajoutez d'abord son adresse (*Supabase › SQL Editor*), puis créez son compte (*Authentication › Users › Add user*) :

```sql
insert into private.allowed_emails (email) values ('collegue@votre-agence.fr');
```

### 3. Réglages d'authentification Supabase — à faire dans le tableau de bord

Ces réglages ne sont pas accessibles par API depuis l'outil de déploiement utilisé. Rendez-vous dans
*Authentication › Sign In / Providers* et *URL Configuration* :

- **Site URL** : `https://web-leads-clipera1.vercel.app` (ou votre domaine).
- **Redirect URLs** : `https://web-leads-clipera1.vercel.app/auth/callback` (et `http://localhost:3000/auth/callback`
  en local). Ce réglage est nécessaire **uniquement pour le lien magique** ; la connexion par mot de passe fonctionne
  sans lui.
- Facultatif : désactivez *Allow new users to sign up*. La base refuse déjà toute adresse non autorisée.
- Recommandé : activez *Leaked password protection*, signalée par l'outil de conseil Supabase.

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

### 5. Déploiement Vercel — fait

- Le projet `web-leads` (équipe Clipera) utilise `apps/leads` comme répertoire racine, le framework Next.js et la région
  `cdg1` (`vercel.json`).
- Variables configurées : `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, toutes deux publiques par
  conception. Les clés serveur facultatives sont `ANTHROPIC_API_KEY`, `ADMIN_EMAILS`, `LEADS_USER_AGENT` et
  `OVERPASS_URL` (voir `.env.example`). Les ajouter demande ensuite un redéploiement.
- Le projet n'est **pas relié au dépôt Git**. Les mises en production se lancent depuis la branche
  `claude/focused-thompson-mtlvtm` : bouton *Redeploy* sur Vercel, ou un nouveau déploiement de cette branche. Ce choix
  évite qu'un push sur `main`, qui déploie Clipera, ne déclenche des builds de ce projet. Pour des déploiements
  automatiques, reliez le dépôt dans *Settings › Git* et choisissez la branche de production.
- Protection Vercel : les URL propres à chaque déploiement et les prévisualisations exigent un compte Vercel de l'équipe.
  Le domaine de production est accessible et protégé par la connexion de l'application.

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

- **Vérifié** : lint, typage, build de production, 105 tests unitaires, 35 tests SQL (schéma, RLS, logique CRM,
  inscriptions fermées).
- **Vérifié en production** (20 décembre 2026, comptes de test temporaires supprimés ensuite) : **11/11 scénarios de
  bout en bout** contre https://web-leads-clipera1.vercel.app (voir [e2e/README.md](e2e/README.md)). Concrètement :
  connexion, accès refusé (redirection, API 401, compte hors liste en 403), recherche « Restaurants » à Montbrison via
  l'API Géo (28 résultats SIRENE réels), fiche, liste, statut, appel, message, relance, persistance après reconnexion.
  L'inscription publique est refusée par la base. Le scénario 12 (source en échec simulée) demande un serveur local : il
  a été réussi en local.
- **Sources réelles depuis la production** : SIRENE, OpenStreetMap (Overpass, instance `ovp.dresel.systems`), API Géo
  et géocodeur IGN fonctionnent. Recherche « Tous les commerces & artisans locaux », 10 km autour de
  Pierrefontaine-les-Varans : **terminée**, 401 commerces et artisans, **36 avec téléphone** affichés en tête, aucune
  école ni administration (voir [docs/SOURCES.md](docs/SOURCES.md)).
- **Téléphones** : SIRENE n'en publie pas ; OpenStreetMap et les sites officiels en apportent une partie. Pour les autres,
  « Trouver le numéro » sur la fiche (liens Google Maps / PagesJaunes / Google, et recherche web IA avec source citée si
  `ANTHROPIC_API_KEY` est configurée ; non exécutée avec une vraie clé à ce jour).
- **Assistant IA** : le code est complet mais n'a pas été exercé, faute de clé. Le mode « modèles » a été vérifié.
- **Non inclus** : envoi d'e-mails ou de messages (volontairement), multi-utilisateurs, facturation.
