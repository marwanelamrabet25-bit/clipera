# Environnement

La marche à suivre pour la production, dans l’ordre et sans vocabulaire technique, est dans [docs/MISE_EN_SERVICE.md](docs/MISE_EN_SERVICE.md). Cette page sert de référence.

## Variables

| Variable | Rôle | Sans elle |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Adresse du projet Supabase | Rien ne démarre |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique | Rien ne démarre |
| `NEXT_PUBLIC_SITE_URL` | Adresse du site : liens des emails, retour de Stripe, référencement | Liens faux |
| `SUPABASE_SECRET_KEY` | Clé serveur : abonnements, mesure, suppression de compte | Inscriptions fermées, aucune mesure |
| `STRIPE_SECRET_KEY` `STRIPE_PUBLISHABLE_KEY` | Clés de Stripe, du même mode toutes les deux | Inscriptions fermées |
| `STRIPE_WEBHOOK_SECRET` | Donnée par le bouton « Préparer Stripe » de `/pilotage` | Inscriptions fermées |
| `CRON_SECRET` | Protège le passage quotidien | Inscriptions fermées |
| `SMTP_HOST` `SMTP_FROM` `SMTP_PORT` `SMTP_USER` `SMTP_PASSWORD` | Envoi des emails | Inscriptions fermées ; les liens d’invitation s’affichent pour être transmis |

Seules les trois premières sont publiques. Ne jamais préfixer un secret par `NEXT_PUBLIC_` : il partirait dans le navigateur. `/pilotage` liste ce qui manque.

En mode réel s’ajoutent deux conditions, dans `src/content/societe.ts` : l’identité de l’éditeur et le nom du service d’emails.

## Supabase

- Projet **distinct de celui de Clipera**, en région européenne. `supabase link`, puis `supabase db push` depuis `apps/immopilot`. Les espaces de fichiers privés sont créés par les migrations.
- **Authentication, URL Configuration** : *Site URL* = adresse du site, et `https://…/auth/confirm**` dans *Redirect URLs*. Sans cela, les liens des emails mènent à une page morte.
- **Authentication, Sign In / Providers, Email** : *Confirm email* est désactivé, le compte s’ouvre sans vérifier l’adresse. Une personne peut donc s’inscrire avec une adresse qui n’est pas la sienne ; elle n’accède à aucune agence pour autant, car une invitation exige son lien secret.
- **SMTP Settings** : sert au mot de passe oublié. L’envoi fourni par défaut n’écrit qu’aux membres de votre organisation Supabase.
- **Email Templates** : les trois modèles de `supabase/templates`, en français.
- Sauvegardes : vérifier leur fréquence et essayer une restauration.

## Vercel

- Dossier racine `apps/immopilot`, région Paris (`cdg1`).
- `vercel.json` programme le passage quotidien à 8 h, heure universelle.
- Le script `build` efface le cache de Next.js avant de construire. Sans cela, une ancienne feuille de style peut rester en ligne : ne pas remplacer la commande de construction dans les réglages du projet.

## Lancer les parcours

Base locale démarrée, démonstration chargée, puis dans `.env.local`, en plus de Supabase et de la boîte mail locale (`SMTP_HOST=127.0.0.1`, `SMTP_PORT=54325`) :

```
STRIPE_API_LOCALE=http://127.0.0.1:12111
STRIPE_SECRET_KEY=sk_test_local
STRIPE_PUBLISHABLE_KEY=pk_test_local
STRIPE_WEBHOOK_SECRET=whsec_local_pilot_immo
CRON_SECRET=local
```

```bash
DEMO_PASSWORD="…" pnpm seed:demo
pnpm build && pnpm start
DEMO_PASSWORD="…" pnpm test:e2e     # dans une autre fenêtre ; Playwright requis : npm i -g playwright
```

`STRIPE_API_LOCALE` n’est pris en compte que vers une adresse de la machine. Ne jamais lancer les tests ni la démonstration sur la production : les deux refusent une base non locale.
