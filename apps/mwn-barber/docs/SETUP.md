# Mise en place

Ce document décrit comment préparer la base Supabase, créer le compte administrateur, faire le premier paramétrage et travailler en local. La mise en ligne sur Vercel est décrite dans [DEPLOIEMENT.md](DEPLOIEMENT.md).

Prérequis : Node.js 20.9 ou plus récent et pnpm 10 (`corepack enable`). Toutes les commandes se lancent depuis `apps/mwn-barber/`.

---

## 1. Créer le projet Supabase

1. Sur [supabase.com](https://supabase.com), créer un projet.
   - **Choisir une région de l'Union européenne** (Paris ou Francfort, par exemple). La page « Données personnelles » du site indique que les données sont hébergées dans l'UE.
2. Noter le mot de passe de la base, qui sert à `supabase db push`.
3. Dans **Project Settings → API Keys**, relever les trois valeurs suivantes :
   - l'URL du projet, pour `NEXT_PUBLIC_SUPABASE_URL` ;
   - la clé **publishable** (`sb_publishable_…`), pour `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ;
   - une clé **secret** (`sb_secret_…`), pour `SUPABASE_SECRET_KEY`. Elle sert côté serveur uniquement : ne jamais la mettre dans une variable `NEXT_PUBLIC_…`.

## 2. Appliquer les migrations

Les fichiers de `supabase/migrations/` s'appliquent **dans l'ordre**, une seule fois chacun :

| Fichier | Contenu |
|---|---|
| `…000100_schema.sql` | Tables, contraintes (dont l'anti double-réservation) |
| `…000200_functions.sql` | Fonctions métier : demandes, acceptation, confirmation, expiration, file d'e-mails |
| `…000300_security.sql` | Règles d'accès (RLS), droits, journal d'audit, publication temps réel |
| `…000400_initial_data.sql` | Données réelles de départ : « Coupe homme » à 10 €, offre de lancement à 5 € |
| `…000500_calendar_sync.sql` | Agendas externes : périodes occupées, suivi de synchronisation |
| `…000600_admin_settings.sql` | Horaires, périodes bloquées, statistiques |
| `…000700_calendar_admin.sql` | Gestion des calendriers connectés |
| `…000800_email_retry.sql` | Renvoi d'un e-mail en échec |

**Option A : Supabase CLI** (recommandée)

```bash
pnpm dlx supabase init            # crée supabase/config.toml ; les migrations existantes sont conservées
pnpm dlx supabase login
pnpm dlx supabase link --project-ref <identifiant-du-projet>
pnpm dlx supabase db push         # applique les migrations dans l'ordre
```

**Option B : éditeur SQL du tableau de bord.** Coller puis exécuter chaque fichier, l'un après l'autre, dans l'ordre du tableau.

Aucune extension Postgres supplémentaire n'est nécessaire.

Les migrations n'inventent ni horaires d'ouverture, ni adresse, ni clients. La seule donnée insérée est la prestation réelle :

- **Coupe homme**, 30 minutes, tarif normal 10 € ;
- **Offre de lancement** à 5 €, valable pour les rendez-vous **jusqu'au 4 janvier 2027 inclus**.

La durée de 30 minutes et la date de fin de l'offre se modifient dans **Prestations et tarifs**, sans toucher au code.

## 3. Régler l'authentification Supabase

Dans **Authentication** :

1. **Désactiver les inscriptions** (« Allow new users to sign up » désactivé). Seul le compte créé à l'étape 4 doit exister.
2. Laisser le fournisseur **Email** (mot de passe) activé. Aucun autre fournisseur n'est utilisé.
3. Dans **URL Configuration**, mettre l'adresse du site en **Site URL** (par exemple `https://www.exemple.fr`).

Dans **Project Settings → Data API** :

- le schéma exposé doit rester `public` ;
- le schéma `private` **ne doit pas** être exposé (il contient les fonctions internes).

Dans **Database → Publications**, la publication `supabase_realtime` doit contenir `notifications` et `bookings`. C'est la migration 300 qui les ajoute ; il suffit de vérifier.

## 4. Créer le compte administrateur

Renseigner `NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SECRET_KEY` dans `.env.local` (voir `.env.example`), puis lancer :

```bash
pnpm admin:create prenom.nom@exemple.fr
```

- Le mot de passe est demandé deux fois, en saisie masquée, 12 caractères minimum.
- Il n'est ni affiché ni enregistré ailleurs que dans Supabase Auth, où il est haché.
- Le compte est créé, confirmé, puis inscrit dans la table `admins`.
- Un compte Supabase qui ne figure pas dans `admins` n'a accès à rien.

Pour changer le mot de passe plus tard :

```bash
pnpm admin:create prenom.nom@exemple.fr --reset-password
```

Il peut aussi être changé depuis **Admin → Paramètres → Compte**.

**Sans terminal**, depuis le tableau de bord Supabase :

1. **Authentication → Users → Add user → Create new user** : saisir l'e-mail et le mot de passe (12 caractères minimum), cocher « Auto Confirm User ».
2. **SQL Editor**, exécuter (en remplaçant l'adresse) :

```sql
insert into public.admins (user_id)
select id from auth.users where email = lower('prenom.nom@exemple.fr')
on conflict do nothing;
```

La requête doit indiquer « 1 row affected ». Avec 0, l'adresse ne correspond à aucun compte.

## 5. Premier paramétrage (dans l'administration)

Se connecter sur `/admin/login`. Après connexion, on arrive sur le tableau de bord.

1. **Paramètres**
   - E-mail de notification : il reçoit chaque nouvelle demande.
   - **Adresse du salon** : elle n'est jamais affichée publiquement et n'est communiquée au client qu'après sa confirmation.
   - Rendez-vous à domicile : activé ou non, rayon en km, communes acceptées, frais et temps de déplacement.
   - Délais : réponse à une demande, délai de confirmation laissé au client, délai d'annulation.
   - Rappels : désactivés par défaut. Accusé de réception des demandes. Durée de conservation des données.
   - Bouton **« Envoyer un e-mail de test »** : le résultat affiché est la réponse réelle de Resend.
2. **Disponibilités** : horaires d'ouverture par jour, avec plusieurs plages possibles pour les pauses. Ajouter aussi les fermetures, congés et périodes bloquées. Le bouton « Bloquer les jours fériés » ferme d'un coup tous les jours fériés français de l'année.
3. **Prestations et tarifs** : vérifier le prix normal, le prix de l'offre et sa date de fin.
4. **Calendriers connectés** (facultatif) : voir [CALENDRIER-APPLE.md](CALENDRIER-APPLE.md).

Tant qu'aucun horaire n'est saisi, la page `/reserver` ne propose aucun créneau. C'est voulu : rien n'est inventé.

## 6. Mentions légales à compléter

La page `/confidentialite` décrit les données collectées et leur usage.

L'identité de l'exploitant n'y figure pas encore. **Le propriétaire doit la compléter** avant la mise en ligne : nom ou raison sociale, statut, SIRET, contact. Il faut aussi indiquer l'hébergeur du site (Vercel), conformément aux obligations légales françaises.

---

## Développement local

### Variante 1 : pile officielle Supabase (Docker)

Sur un poste avec Docker :

```bash
pnpm dlx supabase init      # une seule fois
pnpm dlx supabase start     # affiche l'URL locale et les clés
pnpm dlx supabase db reset  # applique supabase/migrations/
```

Reporter ensuite l'URL et les clés affichées dans `.env.local`.

> Cette variante n'a pas pu être exécutée pendant le développement : le téléchargement des images Docker était bloqué dans l'environnement de travail. Elle suit la procédure standard du CLI Supabase.

### Variante 2 : pile locale sans Docker (utilisée pour tous les tests)

`scripts/local-stack/` reproduit l'essentiel de Supabase avec des services lancés directement :

| Service | Port | Rôle |
|---|---|---|
| Postgres 16 (déjà installé sur la machine) | 5432 | Base `mwn_local` |
| PostgREST 12 | 54331 | API `/rest/v1` |
| Supabase Auth (GoTrue, compilé depuis github.com/supabase/auth) | 54332 | API `/auth/v1`, inscriptions désactivées |
| Passerelle Node (`gateway.mjs`) | 54321 | Point d'entrée unique ; convertit les clés `sb_publishable_…` / `sb_secret_…` en rôles `anon` / `service_role` |
| Faux Resend (`mock-resend.mjs`) | 54330 | Reçoit les e-mails ; peut simuler des pannes |

```bash
POSTGREST_BIN=/chemin/postgrest \
GOTRUE_BIN=/chemin/gotrue \
GOTRUE_MIGRATIONS=/chemin/supabase-auth/migrations \
SITE_URL=http://localhost:3100 \
pnpm local:stack          # --reset pour repartir d'une base vide
```

Le script :

- crée la base si besoin ;
- applique les migrations de Supabase Auth puis celles de l'application (une seule fois chacune) ;
- démarre les services ;
- écrit les variables locales dans `.local-stack/env`, à recopier dans `.env.local`.

`scripts/local-stack/stop.sh` arrête uniquement les services qu'il a lancés.

Données de démonstration (base locale uniquement, noms fictifs, domaine `example.test`) :

```bash
pnpm admin:create admin@mwn-barber.test
psql postgres://postgres:postgres@127.0.0.1:5432/mwn_local -v admin_email=admin@mwn-barber.test -f scripts/local-stack/seed-demo.sql
```

Ce script ajoute des horaires du mardi au samedi, une adresse d'exemple et quelques réservations fictives. **Ne jamais l'exécuter sur la base de production.**
