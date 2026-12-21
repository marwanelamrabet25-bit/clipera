# Déploiement sur Vercel

Prérequis : base Supabase prête (migrations appliquées, compte administrateur créé, voir [SETUP.md](SETUP.md)) et domaine d'envoi vérifié chez Resend (voir [EMAILS.md](EMAILS.md)).

## 1. Créer le projet

1. Sur Vercel : **Add New → Project**, puis importer le dépôt Git.
2. **Root Directory** : `apps/mwn-barber`. L'application vit dans ce sous-dossier, avec son propre `pnpm-lock.yaml`.
3. Framework : Next.js, détecté automatiquement. Les commandes d'installation et de compilation par défaut conviennent (`pnpm install`, `next build`).
4. **Project Settings → Functions → Region** : choisir une région proche de la base Supabase. Par exemple Paris (`cdg1`) si le projet Supabase est à Paris, ou Francfort (`fra1`) s'il est à Francfort. Chaque requête interroge la base : la proximité compte.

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
