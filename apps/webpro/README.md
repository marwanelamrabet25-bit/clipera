# WEBPRO AGENCY — site officiel

> « Votre présence en ligne, notre métier. »
> Agence digitale basée à **Pierrefontaine-les-Varans (Doubs, 25)**. Deux prestations : **création de sites internet** et **gestion des réseaux sociaux** (visuels, montage vidéo, Reels et contenus courts compris), pour les professionnels de tout le Doubs.

Ce dossier est un projet **indépendant** du reste du dépôt (Clipera) : il a ses propres dépendances, sa configuration et son déploiement.

## Sommaire
- [Lancer le site](#lancer-le-site)
- [Pages](#pages)
- [Modifier les contenus](#modifier-les-contenus)
- [Offres et tarifs](#offres-et-tarifs)
- [Formulaires et demandes](#formulaires-et-demandes)
- [Déploiement](#déploiement)
- [Contrôle qualité](#contrôle-qualité)
- [Documentation](#documentation)

## Lancer le site
Prérequis : Node.js 20 ou plus récent, pnpm 10.

```bash
cd apps/webpro
pnpm install
cp .env.example .env.local   # puis renseigner les valeurs
pnpm dev                     # http://localhost:3000
```

Production locale :
```bash
pnpm build && pnpm start
```

Vérifications : `pnpm typecheck`, `pnpm lint`, `pnpm build` (ou `pnpm check` pour les trois).

## Stack
- **Next.js 16** (App Router, pages statiques), **React 19.3**, **TypeScript strict**
- **Tailwind CSS 4** (design system dans `src/app/globals.css`)
- **Lucide** pour les icônes
- Animations : CSS + un seul observateur `IntersectionObserver` + View Transitions natives. Aucune bibliothèque d'animation : c'est plus léger qu'un Framer Motion ou un GSAP pour le même rendu (voir `docs/DESIGN-SYSTEM.md`).
- Une seule police, auto-hébergée (aucune requête vers Google Fonts) : Manrope, avec des polices de remplacement calibrées pour que rien ne bouge à son arrivée.
- Styles écrits dans la page (`experimental.inlineCss`) : premier affichage plus rapide pour un nouveau visiteur (mesures dans `docs/CHECKLISTS.md`).
- Balise Google (Google Analytics, `src/config/tracking.ts`) chargée **seulement après « Tout accepter »** : bandeau dans `src/components/consent`, choix gardé 6 mois, retrait par « Gérer les cookies » dans le pied de page. Événements : `generate_lead` (demande réellement envoyée) et `clic_telephone`. Jamais chargée en local ni en prévisualisation. Les statistiques de visite passent par Vercel Web Analytics (`<Analytics />` dans `src/app/layout.tsx`), qui fonctionne sans cookie ; à activer dans Vercel → Analytics pour un nouveau projet.

## Pages
| URL | Rôle |
| --- | --- |
| `/` | Accueil : 2 prestations, maquette gratuite, tarifs, méthode, ancrage local, FAQ |
| `/creation-site-web` | Première prestation : création de sites internet |
| `/gestion-reseaux-sociaux` | Seconde prestation : gestion des réseaux sociaux (vidéos, Reels et contenus courts inclus) |
| `/maquette-gratuite` | Offre « maquette gratuite » + formulaire dédié |
| `/tarifs` | Site Internet, Gestion des réseaux sociaux, WEBPRO PACK, option WEBPRO CARE |
| `/a-propos` | L'agence |
| `/contact` | Formulaire et coordonnées (`/contact?offre=site|social|pack|care` présélectionne l'offre) |
| `/blog` · `/blog/[slug]` | Conseils (2 articles) |
| `/mentions-legales` · `/politique-confidentialite` | Pages légales (à compléter) |

Pas de page « Réalisations » : l'agence ne présente pas de réalisations clients pour l'instant. Les anciennes adresses (`/realisations`, `/portfolio`, `/apercu/...`) redirigent temporairement vers les démonstrations de la page Création de sites ; `/creation-contenu` redirige vers la section vidéos de la page réseaux sociaux. Voir `next.config.ts`.

## Modifier les contenus
Toutes les informations modifiables sont centralisées :

| Fichier | Contenu |
| --- | --- |
| `src/config/site.ts` | Nom, signature, coordonnées, localisation, zone d'intervention, **réseaux sociaux** (URL à renseigner) |
| `src/config/services.ts` | Les **deux** catégories de prestations |
| `src/config/offers.ts` | **Offres et tarifs** (voir ci-dessous) |
| `src/config/legal.ts` | **Informations légales** : à compléter avant publication |
| `src/config/navigation.ts` | Menus et appel à l'action principal |
| `src/content/metiers.ts` | **Neuf métiers** : plan de page, ce que cherchent les clients, idées de contenus, déroulé vidéo |
| `src/content/demos.ts` | **Trois démonstrations** : nom, secteur, adresse, mention obligatoire |
| `src/content/method.ts` · `src/content/mockup-steps.ts` | Étapes de la méthode et de la maquette gratuite |
| `src/content/faq.ts` | Questions fréquentes communes (montants lus dans `offers.ts`) ; chaque page service a aussi les siennes |
| `src/content/articles.ts` | Articles de conseils |
| `src/app/sitemap.ts` | Date de dernière modification de chaque page, à changer quand son contenu change |

Après une modification de textes : `python3 scripts/fr-typo.py src` (espaces insécables, apostrophes).

## Offres et tarifs
**Un seul fichier : `src/config/offers.ts`.** Cartes tarifaires, pages services, FAQ, formulaires, images de partage et données structurées y lisent les montants : aucun prix n'est écrit ailleurs (contrôle : `grep -rn "€" src` ne doit rien trouver hors de ce fichier et de `src/config/legal.ts`).

| Offre | Montant | Facturation |
| --- | --- | --- |
| Site Internet | 99 € | paiement unique, sans abonnement obligatoire |
| Gestion des réseaux sociaux | 49,99 € | par mois |
| WEBPRO PACK | 49,99 € + 39,99 € | création du site en paiement unique **+** réseaux sociaux par mois (deux paiements distincts) ; économie mensuelle calculée automatiquement (10 €) |
| WEBPRO CARE (option) | 14,99 € / mois envisagé | `status: "on-request"` → affiché « Maintenance facultative — sur demande », sans prix, tant que les conditions ne sont pas validées |

Pour chaque offre : nom, description, lignes de facturation (`once` / `month`), contenu, éléments non compris, conditions (vide = non communiquées, rien n'est inventé), visibilité (`visible`). Les quantités de la gestion des réseaux sociaux ne sont pas validées : une fois fixées, les écrire dans `includes`. La mention de TVA (`vatNote`) s'affiche dès qu'elle est renseignée.

### Visuels : des plans et trois démonstrations
Les plans sont dessinés en code (`src/components/metiers/`) à partir des textes de `src/content/metiers.ts` : plan de page qui change avec le métier choisi, formats de publication, déroulé d'une vidéo, aperçu Google. Ils s'adressent au visiteur (« Votre entreprise », « Vos chantiers ») et sont présentés comme des exemples.

Les seules captures sont celles des trois sites de démonstration (`src/content/demos.ts`, `src/components/demos/`, `src/assets/demos/`), réellement en ligne et toujours annoncés comme des projets conceptuels pour des entreprises fictives. Leur code est dans `demos/`.

Si le visiteur saisit le nom de son entreprise ou sa commune, le plan se personnalise dans son navigateur ; ces mots restent dans l'onglet et préremplissent la demande de maquette.

Les anciens exemples (entreprises fictives, pages `/apercu/...`) ont été retirés ; le code reste dans l'historique Git (commit `ba53c54`).

### Logo
Le logo officiel a été extrait de la planche d'identité fournie (`brand/source/planche-identite-visuelle.png`) avec fond transparent, sans modification des proportions (script : `brand/extract-logo.py`). Fichiers : `public/brand/`, favicon et icônes : `src/app/`.
**À prévoir** : remplacer par les fichiers sources vectoriels (SVG) dès qu'ils sont disponibles, pour une netteté parfaite sur grand écran.

## Formulaires et demandes
Deux formulaires : **contact** (`/contact`) et **maquette gratuite** (`/maquette-gratuite`). Les demandes sont envoyées par email à **webproagency25@gmail.com** via **Resend**, côté serveur uniquement (`src/lib/mailer.ts`, modèles `src/lib/email-templates.ts`).

Fonctionnement :
1. validation dans le navigateur, puis **validation stricte côté serveur** (`src/lib/contact-schema.ts`, `src/lib/mockup-schema.ts`) ;
2. le serveur tente l'envoi ; la confirmation « Merci… » ne s'affiche **que si Resend a accepté l'email** (réponse avec identifiant) ;
3. sinon, un message d'erreur explicite s'affiche, les champs restent remplis et le visiteur peut écrire depuis sa messagerie ou appeler ;
4. bouton désactivé et indicateur de chargement pendant l'envoi (pas de double soumission).

Sécurité : clé API uniquement dans les variables d'environnement serveur ; champ piège invisible (`hp_confirm`) et délai minimal de remplissage, **sans faux succès** ; limite de 5 envois / 10 min par IP (au mieux, par instance) ; champs d'une ligne nettoyés (aucun retour à la ligne : pas d'injection d'en-têtes) ; HTML de l'email entièrement échappé ; protection CSRF native des actions serveur Next.js ; aucune donnée personnelle dans les journaux.

Emails reçus : objet explicite (`[WEBPRO] Nouvelle demande de contact — …` / `[WEBPRO] Demande de maquette gratuite — …`), badge distinct, tous les champs (champs vides indiqués « Non renseigné »), message complet, **date de réception** (heure de Paris), « Répondre » adressé directement au prospect. Accusé de réception au prospect : prévu, désactivé par défaut (voir ci-dessous).

### Activer l'envoi réel (Resend) — étapes
1. Créer un compte gratuit sur **resend.com** avec l'adresse **webproagency25@gmail.com** (important : sans domaine vérifié, Resend n'envoie qu'à l'adresse du compte, via l'expéditeur de test `onboarding@resend.dev`).
2. Resend → **API Keys** → **Create API Key** → permission *Sending access* → copier la clé (elle ne s'affiche qu'une fois).
3. Vercel → projet **webpro-agency** → **Settings** → **Environment Variables** → ajouter `RESEND_API_KEY` = la clé, environnements *Production* et *Preview*, type *Sensitive*. (`CONTACT_TO_EMAIL` est déjà défini sur `webproagency25@gmail.com`.)
4. Redéployer (Vercel → Deployments → ⋯ → *Redeploy*), puis envoyer une demande de test depuis **chaque** formulaire et vérifier la réception dans Gmail (penser au dossier *Spam* / *Promotions* la première fois, et marquer l'expéditeur comme fiable).
5. **Plus tard, avec un nom de domaine** : Resend → *Domains* → *Add Domain* → ajouter chez le registraire les enregistrements DNS indiqués (SPF/DKIM) → une fois vérifié, définir `CONTACT_FROM_EMAIL` = `WEBPRO AGENCY <contact@votre-domaine.fr>` et, si souhaité, `CONTACT_AUTOREPLY` = `true` pour l'accusé de réception automatique au prospect.

Tant que `RESEND_API_KEY` n'est pas défini, rien n'est envoyé et le formulaire l'indique honnêtement au visiteur.

**État actuel (5 décembre 2026)** : clé ajoutée en Production, envoi testé en réel sur les deux formulaires, emails bien reçus dans webproagency25@gmail.com (expéditeur de test `onboarding@resend.dev` : vérifier le dossier Spam au début). Les prévisualisations Vercel n'ont pas la clé et n'envoient donc rien.

## Déploiement
Recommandé : **Vercel** (créateurs de Next.js, offre gratuite adaptée à un site vitrine). Tout hébergeur Node.js convient aussi (`pnpm build && pnpm start`).

1. Importer le dépôt dans Vercel, **Root Directory : `apps/webpro`** (framework détecté automatiquement).
2. Variables d'environnement (Production) : `RESEND_API_KEY` (secrète), `CONTACT_TO_EMAIL`, puis, une fois le domaine et les mentions légales prêts, `NEXT_PUBLIC_SITE_URL` (rend le site indexable), `CONTACT_FROM_EMAIL`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`.
3. Ajouter le nom de domaine, rediriger la variante sans/avec `www` vers l'adresse principale (réglage Vercel « Redirect »). HTTPS est automatique.
4. Le site n'est indexable qu'en production **et** si `NEXT_PUBLIC_SITE_URL` est définie ; sinon (prévisualisations, adresse provisoire) `robots.txt` et la balise `noindex` bloquent l'indexation.
5. Compléter `src/config/legal.ts` (dont l'hébergeur), redéployer.
6. Suivre `docs/CHECKLISTS.md`.

## Contrôle qualité
```bash
pnpm typecheck && pnpm lint                                     # types et règles de code
NEXT_PUBLIC_SITE_URL=https://www.webproagency.fr pnpm build     # version de production, indexable
pnpm start                                                      # dans un autre terminal
BASE_URL=http://localhost:3000 pnpm qa                          # 13 pages × 10 largeurs, liens, ancres, canonical, stabilité
BASE_URL=http://localhost:3000 pnpm e2e                         # 29 vérifications dans un vrai navigateur
BASE_URL=http://localhost:3000 pnpm serp                        # titres et descriptions sans coupure dans Google
```
- `qa` : statut HTTP, erreurs console, images cassées, attributs alt, identifiants en double, débordement de 320 à 1920 px, H1 unique, titres et descriptions uniques, canonical exact (jamais une adresse Vercel), données structurées valides, liens internes et ancres ; et décalage de la page quand la police arrive tard (neuf tailles d'écran).
- `e2e` : les deux formulaires (erreurs, focus, piège à robots, repli sans configuration), présélection d'offre, barre d'action mobile, menus (focus, Échap, défilement bloqué), lien d'évitement, FAQ, rendu sans JavaScript et avec mouvement réduit.
- `serp` : mesure en pixels, avec les métriques d'Arial.

Playwright (Chromium) et Pillow doivent être installés sur la machine. Derniers résultats et mesures de performance : `docs/CHECKLISTS.md`, § 5.

## Documentation
- [`docs/A-VALIDER.md`](docs/A-VALIDER.md) — **informations manquantes et points à valider avant publication**
- [`docs/CHECKLISTS.md`](docs/CHECKLISTS.md) — avant mise en ligne, Google Search Console, Google Business Profile
- [`docs/SEO-LOCAL.md`](docs/SEO-LOCAL.md) — stratégie SEO locale, mots-clés, mapping par page
- [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) — direction artistique, typographie, grille, composants, mouvement
