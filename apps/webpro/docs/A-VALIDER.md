# Éléments manquants et points à valider avant publication

Rien de ce qui suit n'a été inventé sur le site : chaque information inconnue est soit absente, soit marquée « À compléter ».

## Informations manquantes (bloquantes pour la publication)
| Élément | Où le renseigner | Effet actuel |
| --- | --- | --- |
| Indexation Google (`NEXT_PUBLIC_SITE_URL`) | ✅ Domaine `www.webproagency.fr` branché le 5 décembre 2026 (DNS IONOS : A `@` + CNAME `www`, `webproagency.fr` redirige vers `www`) ; `NEXT_PUBLIC_SITE_URL=https://www.webproagency.fr` définie en Production le 5 décembre 2026. Reste : déclarer le site dans Google Search Console et envoyer le sitemap (compte Google du propriétaire) | Tant que Search Console n'est pas configurée, Google découvrira le site plus lentement |
| Statut juridique, SIREN, SIRET, immatriculation, TVA, adresse légale (identité de l'exploitant ✅ : Marwane Lamrabet) | `src/config/legal.ts` | « À compléter » visible dans les mentions légales — mis de côté, en cours de finalisation par l'exploitant |
| ~~Directeur de la publication~~ | ✅ Marwane Lamrabet (`src/config/legal.ts`) | — |
| Prestataires techniques et durée de conservation des données | `src/app/(site)/politique-confidentialite/page.tsx` | « À compléter » visible |
| ~~Clé API Resend~~ (`RESEND_API_KEY`) | ✅ Ajoutée dans Vercel (Production) le 5 décembre 2026 | Envoi testé en réel sur les deux formulaires : réception confirmée dans webproagency25@gmail.com. Les prévisualisations (Preview) n'envoient pas d'email |
| Téléphone de l'hébergeur (Vercel Inc.) | `src/config/legal.ts` → `host.phone` | « À compléter » visible (non publié sur les pages officielles de Vercel) |

## Informations manquantes (non bloquantes)
| Élément | Où | Effet actuel |
| --- | --- | --- |
| URL Instagram, Facebook, TikTok | `src/config/site.ts` → `socials` | Aucun lien de réseau affiché |
| Logo vectoriel (SVG) et fichiers sources | `public/brand/` | Logo extrait de la planche (PNG, fond transparent) : net en usage courant, moins parfait en très grand format |
| Photos réelles (agence, coulisses, projets) | à ajouter | Le site s'appuie sur les visuels des démonstrations |
| Nom, photo et présentation de la personne derrière l'agence | `src/config/site.ts` → `founder` (+ photo dans `public/`) | Bloc « Qui est derrière WEBPRO AGENCY » masqué (accueil et À propos) tant que nom, photo et présentation ne sont pas tous fournis |
| Réalisations clients | — | Pas de page réalisations ni d'exemple fictif ; visuels = illustrations schématiques. Page de vrais sites de démonstration (avec leur nom de domaine) à créer plus tard |

## Offres et tarifs à valider (`src/config/offers.ts`)
- **Mention fiscale** : les prix sont affichés sans mention TTC / HT. Renseigner `vatNote` selon le statut (ex. « TVA non applicable, art. 293 B du CGI » pour une micro-entreprise en franchise). Obligatoire vis-à-vis des particuliers.
- **Site Internet 99 €** : contenu exact de la prestation (nombre de pages, nombre d'allers-retours sur la maquette, ce que recouvre « mise en ligne selon les conditions convenues »). La carte indique « sans abonnement obligatoire » : à confirmer.
- **Gestion des réseaux sociaux 49,99 €/mois** et **WEBPRO PACK** : nombre de publications, de vidéos et réseaux inclus (`socialQuantities`), durée d'engagement et conditions de résiliation (`conditions`). Aujourd'hui, le site indique qu'ils sont définis avec le client et précisés dans la proposition.
- **WEBPRO PACK** : le site affiche « 10 € d'économie par mois » (calculé : 49,99 − 39,99). Confirmer s'il faut aussi mentionner la différence sur la création du site (99 € seul, 49,99 € dans le pack) : ce n'est pas affiché pour l'instant.
- **WEBPRO CARE** : statut `on-request` (« Maintenance facultative — sur demande », sans prix). Passer à `published` pour afficher 14,99 €/mois une fois les prestations confirmées techniquement avec l'hébergement retenu et la limite des « petites modifications » fixée.
- Conditions générales de vente : à rédiger avant de vendre en ligne ou d'afficher des tarifs à des particuliers.

## Maquette gratuite à valider
- Formulation « première proposition visuelle, pas la création gratuite d'un site complet » et « préparée par nos soins ».
- Ce que contient concrètement la maquette (une page ? un visuel d'accueil ? nombre de versions ?) : volontairement non précisé sur le site.
- Aucun délai n'est annoncé : en ajouter un seulement s'il peut être tenu.
- Processus interne : qui reçoit et traite les demandes arrivées sur `CONTACT_TO_EMAIL` (webproagency25@gmail.com).

## Formulations à valider par l'agence
- Code postal **25510** (Pierrefontaine-les-Varans) dans les données structurées.
- « Nous privilégions les échanges directs, et pouvons aussi avancer à distance selon les projets. »
- Méthode en 5 étapes : contenu des étapes, notamment « Vous recevez ensuite une proposition détaillée » et « prise en main ».
- FAQ : référencement (« une optimisation SEO de base est comprise »), réseaux couverts (Instagram, Facebook, TikTok), validation des publications, remplacement d'un site existant.
- Formulaires : engagement « Elles ne sont ni cédées ni utilisées à d'autres fins » ; tranches de budget (`budgetOptions` dans `src/config/offers.ts`).
- Valeurs de la page À propos (Proximité, Clarté, Exigence, Honnêteté) et principes de l'accueil.
- Articles de conseils (2) : relecture et validation avant publication sous le nom de l'agence.

## Choix faits en autonomie (modifiables)
- Typographies : Manrope + Geist Mono (justification dans `DESIGN-SYSTEM.md`).
- Boutons bleus à texte noir (contraste accessible) plutôt que texte blanc.
- Aucune page géographique par ville au lancement (analyse dans `SEO-LOCAL.md`).
- Champ « budget » (facultatif) rétabli dans le formulaire de contact, à la demande ; tranches modifiables dans `src/config/offers.ts`.
- Suppression du webhook optionnel de copie des demandes (service non nécessaire) : les demandes ne transitent que par Resend.
- Statistiques de visite : **Vercel Web Analytics** activé le 20 décembre 2026 (sans cookie, donc pas de bandeau ; offre Hobby gratuite, 50 000 événements/mois inclus, collecte mise en pause au-delà, rien n'est facturé). Le comptage démarre à cette date : aucun chiffre n'existe pour la période précédente. Politique de confidentialité mise à jour en conséquence. Tableau de bord : Vercel → projet webpro-agency → Analytics.
- Hébergement recommandé : Vercel ; envoi d'emails : Resend. Alternatives possibles.

## Choix de la refonte de décembre 2026 (modifiables)
- Accueil réordonné et raccourci (−13 % de hauteur sur mobile) : hero avec les trois offres et la maquette gratuite visibles dès le premier écran → expertises → maquette gratuite (section claire) → tarifs → ancrage local → méthode courte → FAQ (6 questions) → appel final. Aucun texte supprimé du site : la méthode détaillée et les autres questions restent sur la page Création de sites.
- Le surtitre fait partie du titre H1 sur l'accueil (« Agence web · Doubs (25) »), les tarifs et le contact, pour mieux décrire la page sans changer les textes.
- Page Maquette gratuite : le formulaire suit directement l'en-tête (avant : 2 750 px de défilement sur mobile).
- Barre d'action fixe sur mobile (« Appeler » / « Maquette gratuite ») ; masquée sur Contact et Maquette gratuite.
- Dépendances non mises à jour : versions actuelles sans vulnérabilité connue (`pnpm audit` : 0) ; une montée de version n'apportait rien de mesurable et ajoutait un risque.

## Limites rencontrées pendant la réalisation
- Les sites de référence M-Access et Okato n'étaient pas accessibles depuis l'environnement de travail (noms de domaine introuvables) : ils n'ont pas pu être analysés directement.
- Pas d'accès à des banques d'images ni à des outils de volumes de mots-clés : visuels conçus sur mesure (exemples fictifs) et priorisation SEO qualitative.
- Tests réalisés dans Chromium (desktop, tablette, mobile émulés) ; un test sur appareils réels (Safari iOS notamment) reste à faire.
