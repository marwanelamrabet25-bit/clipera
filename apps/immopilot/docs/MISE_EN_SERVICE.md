# Mettre PILOT IMMO en vente

Ce guide se suit dans l’ordre. Tant qu’il n’est pas terminé, le site est en ligne mais les inscriptions restent fermées : la page d’inscription l’annonce et ne demande aucune carte. La page `/pilotage` de l’application montre à tout moment ce qu’il reste à faire. Elle n’est visible que du compte du propriétaire du service.

**Règle de sécurité** : une clé secrète se colle dans Vercel, nulle part ailleurs. Jamais dans une conversation, un email ou un fichier du projet.

Les réglages se saisissent dans Vercel : projet `immopilot`, **Settings**, **Environment Variables**, environnement **Production**. Un réglage ajouté ne prend effet qu’après un nouveau déploiement : **Deployments**, dernier déploiement, menu « … », **Redeploy**.

## 1. Le nom de domaine

Il est nécessaire : sans lui, les emails de rappel risquent de finir dans les indésirables, et Google référencerait une adresse provisoire.

1. Acheter le nom chez le vendeur de votre choix. Vérifier d’abord sur le site de l’INPI que « PILOT IMMO » est libre.
2. Dans Vercel : projet `immopilot`, **Settings**, **Domains**, ajouter le nom, puis recopier chez le vendeur les lignes indiquées.
3. Dans Vercel, remplacer `NEXT_PUBLIC_SITE_URL` par la nouvelle adresse, avec `https://` et sans barre à la fin.
4. Dans Supabase : **Authentication**, **URL Configuration**. Mettre la nouvelle adresse dans *Site URL*, et ajouter `https://votre-domaine.fr/auth/confirm**` dans *Redirect URLs*.
5. Redéployer. L’ancienne adresse en `vercel.app` renverra d’elle-même vers la nouvelle.

## 2. Les emails

L’application envoie elle-même les invitations et tous les emails de l’abonnement : essai ouvert, rappels avant le premier prélèvement, renouvellement annuel, paiement refusé, résiliation, fin. Sans envoi d’emails, la promesse du rappel ne peut pas être tenue : les inscriptions restent donc fermées.

1. Ouvrir un compte chez un service d’envoi, par exemple Brevo ou Resend, puis y valider votre domaine : il donne des lignes à recopier chez le vendeur du nom.
2. Saisir dans Vercel :

| Réglage | Contenu |
|---|---|
| `SMTP_HOST` | Adresse du serveur, donnée par le service |
| `SMTP_PORT` | `587` |
| `SMTP_USER` et `SMTP_PASSWORD` | Identifiant et clé SMTP donnés par le service |
| `SMTP_FROM` | `PILOT IMMO <bonjour@votre-domaine.fr>` |

3. Saisir les mêmes informations dans Supabase, **Authentication**, **Emails**, **SMTP Settings** : c’est lui qui envoie « mot de passe oublié ». Les textes en français sont dans `supabase/templates`, à coller dans **Email Templates**.
4. Indiquer le nom du service dans `EMAILS`, au bas de `src/content/societe.ts` : la page Confidentialité doit le nommer.

## 3. La base et le passage quotidien

| Réglage | Où le trouver |
|---|---|
| `SUPABASE_SECRET_KEY` | Supabase, projet `immopilot`, **Project Settings**, **API Keys**, clé secrète (`sb_secret_…`) |
| `CRON_SECRET` | Une suite de 40 caractères au hasard, lettres et chiffres, par exemple avec un générateur de mots de passe. Elle protège le passage quotidien de 8 h (heure universelle), qui rattrape les messages perdus et prépare les rappels |

Deux anciens réglages de l’assistant ne servent plus et peuvent être supprimés de Vercel : `DEEPGRAM_API_KEY` et `IMMOPILOT_AI_MODEL`. Supprimer aussi la clé chez Deepgram.

## 4. Stripe, d’abord en mode test

**Utiliser un compte Stripe réservé à PILOT IMMO**, distinct de celui de Clipera : le nom affiché sur le relevé bancaire, les factures, le logo et les réglages de relance s’appliquent à tout le compte. Un même identifiant peut gérer plusieurs comptes : dans Stripe, cliquer sur le nom du compte en haut à gauche, puis créer un compte.

1. Dans Stripe, rester en mode test (ou « environnement de test »).
2. **Développeurs**, **Clés API** : recopier dans Vercel `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`) et `STRIPE_SECRET_KEY` (`sk_test_…`), puis redéployer.
3. Ouvrir `/pilotage` dans l’application, puis cliquer sur **Préparer Stripe**. L’offre, les deux prix, la page de gestion des abonnés et la réception des messages sont créés d’un coup. Le bouton peut être relancé sans risque.
4. Copier la clé affichée (`whsec_…`) dans Vercel, sous le nom `STRIPE_WEBHOOK_SECRET`, puis redéployer. Elle ne s’affiche qu’une fois.
5. Dans Stripe, **Billing**, **Revenue recovery**, **Retries** : garder les nouvelles tentatives automatiques et choisir **Cancel the subscription** (annuler l’abonnement) quand toutes ont échoué. C’est ce que disent les conditions générales.
6. Dans Stripe, **Paramètres** : nom public, adresse du site, email de contact, logo et couleur `#3478F6`. Ils apparaissent sur les factures et sur la page de gestion.
7. Emails envoyés par Stripe à vos clients. **À activer** : le reçu après chaque paiement réussi (**Settings**, **Business**, **Customer emails**, *Successful payments*). **À laisser éteints**, car l’application envoie déjà les siens : rappel de fin d’essai, renouvellement à venir, paiement refusé (**Settings**, **Billing**, **Subscriptions and emails**).

Les libellés de Stripe changent parfois de place ; ceux-ci ont été relevés en décembre 2026.

**Pourquoi deux rappels.** Visa demande un rappel au moins sept jours avant la fin d’un essai, avec un lien pour résilier. Mastercard en demande un entre trois et sept jours avant. L’application en envoie donc un une semaine avant, puis un trois jours avant.

### Tout vérifier soi-même

`/pilotage` affiche un lien privé. Il ouvre l’inscription à vous seul, avec des cartes de test. L’ouvrir dans une fenêtre de navigation privée, avec une autre adresse email que celle de votre compte. Date d’expiration à venir, trois chiffres au choix.

| À faire | Résultat attendu |
|---|---|
| S’inscrire avec la carte `4242 4242 4242 4242` | Le montant et la date sont affichés avant la carte ; l’application s’ouvre ; un email confirme l’essai |
| S’inscrire avec la carte `4000 0000 0000 0002` | Refus expliqué, rien ne s’ouvre |
| S’inscrire avec la carte `4000 0025 0000 3155` | La banque demande une confirmation, puis l’application s’ouvre |
| Paramètres, Abonnement, **Résilier**, puis **Garder l’abonnement** | Deux emails, l’accès reste ouvert |
| `/pilotage`, **Fin dans deux jours** | L’email de rappel arrive, avec la date et le montant exacts |
| `/pilotage`, **Terminer l’essai** | Premier paiement, facture visible dans Paramètres, Abonnement |
| Changer de carte, changer de formule | Page de Stripe, puis retour dans l’application |
| Nouveau compte avec `4000 0000 0000 0341`, puis **Terminer l’essai** | Paiement refusé, email, accès encore ouvert, règlement possible avec une autre carte |

Tant qu’une de ces lignes échoue, ne pas passer en mode réel. Dans Vercel, **Logs** montre l’erreur ; dans Stripe, **Développeurs**, **Webhooks** montre chaque message et la réponse reçue.

## 5. L’identité de l’éditeur

La loi l’exige pour vendre. Compléter `src/content/societe.ts` : nom ou raison sociale, forme et capital, adresse, numéro SIREN, registre, numéro de TVA s’il y en a un, directeur de la publication, email et téléphone. Les pages légales se remplissent toutes seules, et le champ `tva` ajoute la mention voulue à côté des prix.

À faire relire par un professionnel : conditions générales, page Confidentialité, clause de responsabilité.

**TVA.** Le site annonce 19,90 € et 149,90 € comme prix réellement prélevés, sans écrire HT ni TTC tant que le régime n’est pas indiqué, et Stripe les traite comme des prix taxe comprise.

- *Franchise en base* : mettre `tva: "franchise"` dans `src/content/societe.ts`. La mention « TVA non applicable, article 293 B du CGI » s’ajoute alors à côté des prix du site et au pied des factures. À faire avant la première inscription : les factures des personnes déjà inscrites ne changent pas.
- *TVA facturée* : mettre `tva: "ttc"`, le site écrira « Prix TTC ». Le montant prélevé ne change pas, la TVA est comprise dedans. Activer Stripe Tax ou un taux, avec votre comptable. Les agences étant des professionnels, l’affichage HT est aussi possible : c’est un choix à faire avant l’ouverture.

**Facturation électronique.** Entre professionnels français, une facture PDF ne suffira plus à partir du 1er septembre 2027 pour les petites entreprises, selon le calendrier connu en décembre 2026. À voir avec votre comptable : comment relier Stripe à une plateforme agréée.

## 6. Passer en réel

1. Offre Vercel **Pro** : l’offre gratuite est réservée à un usage non commercial. Offre Supabase **Pro** : l’offre gratuite met la base en pause après une semaine calme et ne garde pas de sauvegarde quotidienne.
2. Activer le compte Stripe (identité, compte bancaire), puis passer en mode réel.
3. Remplacer dans Vercel les deux clés Stripe par les clés réelles (`pk_live_…` et `sk_live_…`), puis redéployer.
4. `/pilotage`, **Préparer Stripe** : le mode réel part de zéro, tout y est créé. Copier la nouvelle clé `whsec_…` dans Vercel, à la place de l’ancienne, puis redéployer. Les inscriptions restent fermées jusque-là. Les espaces ouverts avec une carte de test se referment à ce moment.
5. Refaire dans Stripe, en mode réel, les points 5 à 7 de l’étape 4.
6. S’inscrire avec une vraie carte. Vérifier la date, le montant et l’arrivée de l’email de confirmation, qui prouve que les messages de Stripe passent. Puis résilier : rien n’est prélevé.
7. `/pilotage` doit afficher « Les visiteurs peuvent s’inscrire et payer ».

## Ensuite

- **Changer d’adresse** : refaire l’étape 1. `/pilotage` signale alors que Stripe n’envoie pas encore ses messages à la nouvelle adresse, et les inscriptions se ferment. Relancer « Préparer Stripe », copier la nouvelle clé, redéployer, puis supprimer l’ancienne adresse dans Stripe, **Développeurs**, **Webhooks**.
- **Changer un prix** : modifier `src/content/offre.ts`, déployer, relancer « Préparer Stripe ». Les abonnés en place gardent leur ancien prix. Les conditions promettent un préavis de trente jours pour toute hausse qui les concernerait.
- **Offrir un accès** : dans Supabase, table `subscriptions`, ligne de l’espace, mettre `offered` à vrai et `access_until` à `infinity`. Les espaces créés avant la mise en vente sont déjà offerts.
- **Ajouter un administrateur** de `/pilotage` : dans Supabase, ajouter son identifiant à la table `platform_admins`. Rien ne permet de le faire depuis l’application, par sécurité.
- **Référencement** : suivre `docs/REFERENCEMENT.md` dès que le domaine répond.
