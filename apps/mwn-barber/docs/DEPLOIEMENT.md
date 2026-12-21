# Déploiement sur Vercel

Prérequis : base Supabase prête (migrations appliquées, compte administrateur créé, voir [SETUP.md](SETUP.md)) et domaine d'envoi vérifié chez Resend (voir [EMAILS.md](EMAILS.md)).

## 1. Créer le projet

1. Sur Vercel : **Add New → Project**, puis importer le dépôt Git.
2. **Root Directory** : `apps/mwn-barber`. L'application vit dans ce sous-dossier, avec son propre `pnpm-lock.yaml`.
3. Framework : Next.js, détecté automatiquement. Les commandes d'installation et de compilation par défaut conviennent (`pnpm install`, `next build`).
4. Région : `vercel.json` fixe Paris (`cdg1`), à garder proche de la base Supabase (Paris = `eu-west-3`). Chaque requête interroge la base : la proximité compte. Si la base est ailleurs, par exemple à Francfort, mettre `fra1`.
5. Version de Node : fixée par `package.json` (`"engines": { "node": "22.x || 24.x" }`). Vercel prend la plus récente des deux. Ce champ passe avant le réglage du tableau de bord.
6. **Branche de production** : par défaut, la branche principale du dépôt (`main`). Un envoi sur une autre branche crée un déploiement de prévisualisation, sans les variables de production ni la tâche planifiée.

### État actuel du projet Vercel

- Projet `mwn-barber`, équipe Clipera, relié au dépôt, Root Directory `apps/mwn-barber`.
- Le build ne se relance que si `apps/mwn-barber` a changé (« Ignored Build Step » : `git diff --quiet HEAD^ HEAD -- .`).
- Adresse de production : `https://mwn-barber.vercel.app`.
- Base : projet Supabase `mwn-barber`, région Paris (`eu-west-3`). Les 8 migrations y sont appliquées. Le schéma a été comparé à la base locale testée et il est identique : corps des 49 fonctions, colonnes, contraintes et règles RLS (empreintes MD5).
- Déjà saisies en production : `APP_SECRET`, `APP_ENCRYPTION_KEY`, `CRON_SECRET` (Sensitive), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- À faire par le propriétaire, dans les tableaux de bord et jamais dans une conversation :
  1. Copier la clé secrète Supabase (**Project Settings → API Keys → Secret keys**, `sb_secret_…`) dans la variable Vercel `SUPABASE_SECRET_KEY`, type **Sensitive**, environnement Production. Sans elle, le parcours public et la tâche planifiée répondent par une erreur 500.
  2. Supabase → **Authentication → Sign In / Providers** : désactiver « Allow new users to sign up ».
  3. Créer le compte administrateur : **Authentication → Users → Add user** (e-mail + mot de passe, « Auto Confirm User » coché), puis l'ajouter à la table `public.admins` (voir [SETUP.md](SETUP.md)).
  4. Saisir `RESEND_API_KEY` (Sensitive) et `EMAIL_FROM` une fois le domaine vérifié chez Resend.
  5. Relancer le déploiement (**Deployments → … → Redeploy**). Une variable modifiée n'est prise en compte qu'au déploiement suivant.
- Historique des migrations : elles ont été appliquées une par une via l'API Supabase. Leurs numéros dans `supabase_migrations.schema_migrations` ne correspondent donc pas aux noms des fichiers. Avant un futur `supabase db push`, aligner l'historique avec `supabase migration repair`.

## 2. Variables d'environnement

Dans **Project Settings → Environment Variables**, saisir les variables listées dans [`.env.example`](../.env.example).

| Variable | Production | Remarque |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | oui | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | oui | Clé `sb_publishable_…` |
| `SUPABASE_SECRET_KEY` | oui | Clé `sb_secret_…`, à marquer **Sensitive** |
| `NEXT_PUBLIC_SITE_URL` | oui | Adresse définitive, par exemple `https://www.exemple.fr`, sans `/` final : elle sert aux liens des e-mails |
| `APP_SECRET` | oui | `openssl rand -base64 48`, **Sensitive** ; ne plus le changer ensuite |
| `APP_ENCRYPTION_KEY` | oui | `openssl rand -base64 32`, **Sensitive** ; ne plus la changer ensuite |
| `RESEND_API_KEY` | oui | **Sensitive** |
| `EMAIL_FROM` | oui | `MWN BARBER <rendez-vous@domaine-vérifié>` |
| `EMAIL_REPLY_TO` | facultatif | |
| `ADMIN_NOTIFICATION_EMAIL` | facultatif | Utilisée si aucune adresse n'est saisie dans Admin → Paramètres |
| `CRON_SECRET` | oui | `openssl rand -hex 32`, **Sensitive** |
| `GEOCODER_URL` | non | Par défaut : Géoplateforme IGN |
| `ALLOW_INSECURE_CALENDAR_URLS` | **jamais** | Réservée aux tests locaux |

Les déploiements de prévisualisation (Preview) doivent pointer vers **un autre projet Supabase**, de test. Les données de test restent ainsi séparées des vraies réservations.

## 3. Tâche planifiée

`vercel.json` déclare une tâche planifiée (« Schedule ») qui appelle `GET /api/cron/tick` **toutes les 15 minutes** :

```json
"schedules": {
  "mwn-barber-tick": { "schedule": "*/15 * * * *", "path": "/api/cron/tick", "requestMethod": "GET" }
}
```

- Vercel envoie automatiquement l'en-tête `Authorization: Bearer <CRON_SECRET>`. La route refuse tout appel sans ce secret (réponse 401, vérifiée par les tests).
- Les tâches planifiées ne s'exécutent que sur le déploiement de **production**.
- **Offre Hobby** : 15 minutes est l'intervalle le plus court autorisé. Vercel peut décaler chaque exécution dans une fenêtre de 15 minutes.
- **Offre Pro** : on peut passer à `*/5 * * * *` et ajouter `"jitter": 1` pour une exécution plus régulière.

À chaque passage, la tâche :

- fait expirer les demandes restées sans réponse et les acceptations non confirmées à temps ;
- retente les e-mails en échec ;
- envoie les rappels, s'ils sont activés ;
- importe les périodes occupées des agendas connectés ;
- purge les données selon la durée de conservation.

Les e-mails ne dépendent pas de cette tâche. Ils partent **immédiatement** après chaque action, juste après la réponse au visiteur grâce à `after()` de Next.js. La tâche planifiée ne sert qu'aux nouvelles tentatives et aux traitements différés.

Les expirations sont aussi appliquées à chaque opération sur les réservations. Un créneau expiré redevient donc disponible même entre deux passages.

Autre planificateur : n'importe quel service externe peut appeler la même adresse avec le même en-tête.

```bash
curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://www.exemple.fr/api/cron/tick
```

## 4. Domaine

1. **Project Settings → Domains** : ajouter le domaine et suivre les instructions DNS.
2. Mettre à jour `NEXT_PUBLIC_SITE_URL`, puis redéployer.
3. Dans Supabase : **Authentication → URL Configuration → Site URL**, mettre la même adresse.

## 5. Vérifications après la mise en ligne

1. `https://<domaine>/` redirige vers `/reserver`.
2. `/admin` redirige vers `/admin/login`. La connexion mène au tableau de bord.
3. **Paramètres → Envoyer un e-mail de test** : le message doit indiquer que Resend a accepté l'envoi, et l'e-mail doit arriver.
4. **Paramètres → E-mails** : les quatre indicateurs (Clé Resend, Expéditeur, Destinataire des alertes, Envoi automatique) sont au vert.
5. Après 15 à 30 minutes, l'onglet **Cron Jobs / Schedules** du projet Vercel montre des exécutions réussies.
6. Faire une vraie demande avec sa propre adresse e-mail, l'accepter, la confirmer depuis l'e-mail, puis l'annuler. On vérifie ainsi tout le circuit.

## Sécurité en production (rappel)

- La clé secrète Supabase, `APP_SECRET`, `APP_ENCRYPTION_KEY`, `RESEND_API_KEY` et `CRON_SECRET` ne sont lues que côté serveur.
- En-têtes de sécurité appliqués à toutes les pages : `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy`, `Permissions-Policy`.
- Les pages `/admin` et `/reservation` sont marquées `noindex`. Les pages `/reservation` ne sont jamais mises en cache.
