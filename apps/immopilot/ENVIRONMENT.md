# Environnement

## Variables

| Variable | Obligatoire | Rôle |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | oui | Adresse du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | oui | Clé publique |
| `NEXT_PUBLIC_SITE_URL` | oui | Adresse de l'application, reprise dans les emails |
| `SUPABASE_SECRET_KEY` | conseillée | Suppression de compte uniquement. **Serveur seulement** |
| `ANTHROPIC_API_KEY` | non | Assistant et rédaction. Sans elle : réponses calculées et textes tirés de la fiche |
| `IMMOPILOT_AI_MODEL` | non | Modèle, `claude-opus-5-6` par défaut. Avec un « / », par exemple `mistral/mistral-large-3`, l'assistant passe par Vercel AI Gateway au lieu de l'API Claude |
| `AI_GATEWAY_API_KEY` | non | Inutile sur Vercel, où l'identité du déploiement suffit. À fournir ailleurs pour utiliser AI Gateway |
| `IMMOPILOT_AI_EFFORT` | non | `low`, `medium` (défaut) ou `high`. Modèles Claude directs seulement |
| `DEEPGRAM_API_KEY` | non | Dictée. Sans elle, les boutons sont masqués. Copier la clé elle-même, pas son identifiant. `/api/sante` indique si Deepgram l'accepte |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASSWORD` `SMTP_FROM` | non | Emails d'invitation. Sans eux, le lien s'affiche pour être transmis |

Paramètres → Services connectés indique ce qui est configuré. Ne jamais préfixer un secret par `NEXT_PUBLIC_`.

## Mettre en ligne

1. Créer un projet Supabase **distinct de celui de Clipera**, en région européenne.
2. `supabase link` puis `supabase db push` depuis `apps/immopilot`. Les espaces de fichiers privés sont créés par les migrations.
3. Dans Supabase, Authentication :
   - **URL Configuration** : *Site URL* = adresse de l'application, et `https://…/auth/confirm**` dans *Redirect URLs*. Sans cela, les liens des emails mènent à une page morte.
   - **Sign In / Providers → Email** : désactiver *Confirm email*. Le produit ouvre le compte sans vérifier l'adresse. Conséquence : une personne peut s'inscrire avec une adresse qui n'est pas la sienne. Elle n'accède à aucune agence pour autant, car une invitation exige son lien secret.
   - **SMTP Settings** : votre serveur d'envoi. Il sert au mot de passe oublié. Celui fourni par défaut n'écrit qu'aux membres de votre organisation Supabase, quelques emails par heure.
   - **Email Templates** (conseillé) : les trois modèles de `supabase/templates`, en français et valables sur tout appareil. Les modèles standard fonctionnent aussi, mais le lien doit être ouvert dans le navigateur de la demande.
4. Créer le projet d'hébergement avec `apps/immopilot` comme dossier racine, puis y saisir les variables.
5. Vérifier les sauvegardes du plan Supabase : fréquence, durée, et un essai de restauration.
6. Créer un premier compte et refaire le parcours : inscription, client, bien, visite, compte rendu, dictée.

Ne jamais lancer les tests ni la démonstration sur la production : les deux refusent une base non locale.

## Assistant avec l'offre gratuite de Vercel

Vercel offre 5 $ de crédit AI Gateway par mois, sans achat, sur une partie des modèles. Les modèles Claude n'en font pas partie ; `mistral/mistral-large-3` en fait partie (relevé le 26 décembre 2026).

1. Dans Vercel, enregistrer un moyen de paiement : il est exigé pour débloquer le crédit. Ne pas acheter de crédit ni activer la recharge automatique : un achat met fin au crédit offert.
2. Ajouter `IMMOPILOT_AI_MODEL=mistral/mistral-large-3` en production, puis redéployer.

Chaque demande exclut les fournisseurs qui entraînent leurs modèles sur les échanges. Crédit épuisé : l'assistant le dit et répond par des calculs jusqu'au mois suivant.

## Tester l'assistant sans clé

```bash
pnpm test:ai-mock                                     # faux serveur, port 3199
ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://127.0.0.1:3199 pnpm start
DEMO_PASSWORD="…" pnpm seed:demo && DEMO_PASSWORD="…" pnpm test:e2e
```
