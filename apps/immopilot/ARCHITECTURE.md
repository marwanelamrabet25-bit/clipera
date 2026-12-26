# Architecture

Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Radix, Supabase (PostgreSQL, Auth, Storage), Zod, React Hook Form, Recharts.

## Organisation

```
src/app/(auth)      connexion, inscription, invitation, mot de passe
src/app/(app)       les quatorze modules, derrière une session
src/app/(print)     fiche commerciale imprimable
src/app/api         assistant, transcription, exports
src/components      un dossier par module, plus ui/ (composants communs) et shell/ (cadre)
src/lib             règles métier, validation, accès aux données, assistant
supabase            migrations, emails, configuration locale
tests · e2e         unitaires, base, faux modèle · parcours navigateur
```

## Le chemin d'une écriture

Formulaire et assistant suivent exactement le même chemin :

1. validation Zod (`lib/schemas.ts`), dans le navigateur puis de nouveau sur le serveur ;
2. action serveur (`lib/actions`) : session vérifiée, erreurs traduites en français ;
3. `lib/services.ts`, seul endroit qui écrit les données métier ;
4. PostgreSQL applique les droits avec l'identité de l'utilisateur, puis les déclencheurs écrivent l'historique et le journal.

La clé serveur Supabase, qui contourne les droits, ne sert qu'à supprimer un compte.

## Assistant

- Le modèle n'accède jamais à la base. Il dispose de 17 fonctions : 10 lisent avec les droits de l'utilisateur, 7 **préparent** une action.
- Une action préparée est une ligne de `ai_action_proposals`. Rien n'est enregistré avant que la personne clique sur Valider ; elle peut modifier avant. Un verrou empêche une double exécution.
- Un identifiant inventé, une date impossible ou une fiche d'une autre agence est refusé par le serveur, pas par une consigne.
- Il ne peut ni supprimer, ni envoyer, ni publier.
- Sans clé d'API, l'assistant répond aux demandes courantes (journée, relances, retards, bilan) par calcul sur les données.
- Modèle : `claude-opus-5-6` par défaut. Il impose une conservation de 30 jours des échanges chez Anthropic. Si le modèle décline une demande, un modèle de repli est essayé (`fallbacks`).
- Autre voie : un modèle nommé `fournisseur/modèle` passe par Vercel AI Gateway, au même format de messages, sans les options propres à Claude (`src/lib/ai/client.ts`). Les outils, les validations et les contrôles sont identiques.

## Voix

Le navigateur enregistre, `/api/assistant/transcribe` relaie à Deepgram (français, sans réutilisation pour l'entraînement) et rend le texte. L'audio n'est jamais stocké. Le texte suit ensuite le même chemin qu'un message écrit.

## Hors connexion

Le service worker garde uniquement les fichiers de l'interface, **aucune donnée client**. Seul le compte rendu de visite s'écrit sans réseau : il reste sur l'appareil, est affiché « pas encore synchronisé » et part au retour du réseau.

## Sécurité

- Droits par ligne sur toutes les tables ; aucune lecture possible sans connexion.
- Fichiers privés, ouverts par lien signé de courte durée ; documents réservés à la direction possibles.
- Jetons d'invitation hachés, à usage unique, liés à une adresse.
- Politique de contenu stricte, pas d'HTML injecté, redirections internes uniquement, contenu des formulaires absent des journaux.
- Limites d'usage : 150 messages par heure et par personne pour l'assistant, 12 dictées par minute. La seconde est comptée par instance de serveur.

## RGPD

Export d'un client et de toute l'agence, effacement d'un client (anonymisé s'il figure au registre des mandats, qui doit être conservé), durée de conservation réglable avec liste « À trier », journal des opérations sensibles. Rien n'est effacé automatiquement.
