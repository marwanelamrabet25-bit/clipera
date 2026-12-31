# Éléments manquants et points à valider avant publication

Rien de ce qui suit n'a été inventé sur le site : chaque information inconnue est soit absente, soit marquée « À compléter ».

**Le plus utile en premier**
1. Mentions légales : statut, SIREN/SIRET, adresse (`src/config/legal.ts`).
2. Ce que comprend la gestion des réseaux sociaux : nombre de publications, de vidéos, réseaux concernés, durée d'engagement.
3. ~~De vraies démonstrations en ligne~~ ✅ trois sites (voir plus bas) ; reste leur adresse définitive.
4. Le nom, une photo et quelques phrases de la personne derrière l'agence.
5. Search Console : la balise ou l'enregistrement DNS de vérification.

## Informations manquantes (bloquantes pour la publication)
| Élément | Où le renseigner | Effet actuel |
| --- | --- | --- |
| Indexation Google (`NEXT_PUBLIC_SITE_URL`) | ✅ Domaine `www.webproagency.fr` branché le 5 décembre 2026 (DNS IONOS : A `@` + CNAME `www`, `webproagency.fr` redirige vers `www`) ; `NEXT_PUBLIC_SITE_URL=https://www.webproagency.fr` définie en Production le 5 décembre 2026. Reste : déclarer le site dans Google Search Console et envoyer le sitemap (compte Google du propriétaire) | Tant que Search Console n'est pas configurée, Google découvrira le site plus lentement |
| Statut juridique, SIREN, SIRET, immatriculation, TVA, adresse légale (identité de l'exploitant ✅ : Marwane Lamrabet) | `src/config/legal.ts` | « À compléter » visible dans les mentions légales — mis de côté, en cours de finalisation par l'exploitant |
| ~~Directeur de la publication~~ | ✅ Marwane Lamrabet (`src/config/legal.ts`) | — |
| Prestataires techniques et durée de conservation des données | `src/app/(site)/politique-confidentialite/page.tsx` | « À compléter » visible |
| Expéditeur des emails (`CONTACT_FROM_EMAIL`) et accusé de réception (`CONTACT_AUTOREPLY`) | Vercel → Environment Variables, une fois le domaine `webproagency.fr` au statut *Verified* dans Resend | Les demandes arrivent, envoyées depuis l'adresse de test `onboarding@resend.dev` ; le prospect ne reçoit pas d'accusé de réception |
| ~~Clé API Resend~~ (`RESEND_API_KEY`) | ✅ Ajoutée dans Vercel (Production) le 5 décembre 2026 | Envoi testé en réel sur les deux formulaires : réception confirmée dans webproagency25@gmail.com. Les prévisualisations (Preview) n'envoient pas d'email |
| Téléphone de l'hébergeur (Vercel Inc.) | `src/config/legal.ts` → `host.phone` | « À compléter » visible (non publié sur les pages officielles de Vercel) |

## Informations manquantes (non bloquantes)
| Élément | Où | Effet actuel |
| --- | --- | --- |
| Lien de la fiche Google (terminée, deux avis au 24 décembre 2026) | à ajouter dans `src/config/site.ts` | Aucun lien vers les avis sur le site |
| URL Instagram, Facebook, TikTok | `src/config/site.ts` → `socials` | Aucun lien de réseau affiché |
| Logo vectoriel (SVG) et fichiers sources | `public/brand/` | Logo extrait de la planche (PNG, fond transparent) : net en usage courant, moins parfait en très grand format |
| Photos réelles (agence, coulisses, projets) | à ajouter | Le site s'appuie sur des plans de page dessinés en code, présentés comme des exemples |
| Nom, photo et présentation de la personne derrière l'agence | `src/config/site.ts` → `founder` (+ photo dans `public/`) | Bloc « Qui est derrière WEBPRO AGENCY » masqué (accueil et À propos) tant que nom, photo et présentation ne sont pas tous fournis |
| Réalisations clients | — | Pas de page réalisations : le site montre des démonstrations, annoncées comme telles |
| Démonstrations | `src/content/demos.ts` | Trois sites en ligne (artisan, restaurant, coiffeur) ; `demo: null` pour les six autres métiers |

## Démonstrations : trois sites en ligne
Depuis le 25 décembre 2026, à ta demande, le site montre trois sites complets faits pour des entreprises fictives : Chaudeau (plomberie), Maison Éléane (restaurant), Atelier Noir (salon de coiffure).

Où ils apparaissent :
- accueil, dans « Création de sites internet » : une rangée de trois captures ;
- page Création de sites : la même rangée, avec une présentation ;
- sous le plan de page de l'accueil : un lien vers le site du métier choisi (artisan, restaurant, coiffeur) ; pour les autres métiers, un renvoi vers la rangée ;
- pied de page : « Démonstrations » ; les adresses `/realisations`, `/portfolio` et `/apercu` y mènent aussi (redirections temporaires).

Règle : toujours « démonstration » et « entreprise fictive », jamais « client » ni « réalisation ». La mention complète accompagne chaque rangée.

Tout se règle dans `src/content/demos.ts` (nom, secteur, adresse) ; les captures se refont avec `node scripts/demos.cjs`.

À décider :
- **Adresses** : elles sont encore en `vercel.app`. Des sous-domaines de webproagency.fr (gratuits, une ligne DNS par site) feraient plus professionnel ; accord nécessaire avant de toucher aux DNS.
- **Noms** : l'existence d'entreprises ou de marques portant ces trois noms n'a pas été vérifiée dans les registres.

## Offres et tarifs à valider (`src/config/offers.ts`)
- **Mention fiscale** : les prix sont affichés sans mention TTC / HT. Renseigner `vatNote` selon le statut (ex. « TVA non applicable, art. 293 B du CGI » pour une micro-entreprise en franchise). Obligatoire vis-à-vis des particuliers.
- **Site Internet 99 €** : contenu exact de la prestation (nombre de pages, nombre d'allers-retours sur la maquette, ce que recouvre « mise en ligne selon les conditions convenues »). La FAQ des tarifs répond qu'aucun abonnement n'est obligatoire pour le site seul : à confirmer.
- **Gestion des réseaux sociaux 49,99 €/mois** et **WEBPRO PACK** : nombre de publications, de vidéos et réseaux inclus (à écrire dans `includes`), durée d'engagement et conditions de résiliation (`conditions`). Aujourd'hui, le site indique qu'ils sont définis avec le client et précisés dans la proposition.
- **WEBPRO PACK** : la page Tarifs indique « Soit 10 € de moins chaque mois que la gestion des réseaux sociaux seule » (calculé : 49,99 − 39,99). Le tableau met les deux prix côte à côte ; aucun total n'est affiché, puisque l'un est payé une fois et l'autre chaque mois.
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
- Une seule police : Manrope (justification dans `DESIGN-SYSTEM.md`). Geist Mono a été retirée le 24 décembre 2026.
- Boutons bleus à texte noir (contraste accessible) plutôt que texte blanc.
- Aucune page géographique par ville au lancement (analyse dans `SEO-LOCAL.md`).
- Champ « budget » (facultatif) rétabli dans le formulaire de contact, à la demande ; tranches modifiables dans `src/config/offers.ts`.
- Suppression du webhook optionnel de copie des demandes (service non nécessaire) : les demandes ne transitent que par Resend.
- Statistiques de visite : **Vercel Web Analytics** activé le 20 décembre 2026 (sans cookie, non concerné par le bandeau ; offre Hobby gratuite, 50 000 événements/mois inclus, collecte mise en pause au-delà, rien n'est facturé). Le comptage démarre à cette date : aucun chiffre n'existe pour la période précédente. Politique de confidentialité mise à jour en conséquence. Tableau de bord : Vercel → projet webpro-agency → Analytics.
- **Balise Google** (31 décembre 2026, à ta demande, pour la publicité Google Ads) : identifiant `G-9SG0BVWJ7E`, dans `src/config/tracking.ts`. Chargée seulement après « Tout accepter » ; « Tout refuser » a la même forme (règle de la CNIL) ; choix gardé 6 mois ; publicité personnalisée toujours refusée. Conséquences : Google Analytics ne compte que les visiteurs qui acceptent (Vercel compte toutes les visites), et le bouton « Tester » de Google peut ne pas voir la balise, puisqu'il ne clique pas sur « Tout accepter ». À faire par l'agence dans Google : associer Analytics à Google Ads, puis choisir `generate_lead` (demande envoyée) et `clic_telephone` comme événements clés.
- Hébergement recommandé : Vercel ; envoi d'emails : Resend. Alternatives possibles.

## Choix du 24 décembre 2026 (modifiables)
- **Direction** : le noir est l'agence, la feuille blanche est le client, le bleu est l'action. Couleurs, logo, accroche, prix et textes validés conservés.
- **Plan de page par métier** sur l'accueil et la page Création de sites, idées de contenus sur la page Réseaux sociaux : neuf métiers, textes à relire dans `src/content/metiers.ts`. Les titres (« Électricien à Pierrefontaine ») sont des exemples de formulation, pas des clients.
- **Fiches de métiers** (« ce que vos clients cherchent en premier ») : bon sens commercial, sans chiffre ni étude citée. À corriger si ton expérience dit autre chose.
- **Zone d'intervention** : « et, à distance, partout en France » ajouté aux textes et aux données structurées, selon le brief.
- **Données structurées** : le type `Organization` remplace `ProfessionalService` tant qu'aucune adresse n'est publiée ; il redevient `ProfessionalService` tout seul si `streetAddress` est renseigné.
- **Adresse technique** : `webpro-agency.vercel.app` redirige vers `www.webproagency.fr`, pour qu'une seule adresse circule.
- **Pierrefontaine mise en avant** (ta demande du 24 décembre) : l'exemple affiché par défaut est « Électricien à Pierrefontaine » (accueil, création de sites, images de partage, champ « Ma commune »). Valdahon n'est plus cité nulle part sur le site, ni sur la carte, ni dans les données structurées. Règle : ne pas le réintroduire.
- **Autres communes** « Pontarlier », « Ornans », « Haut-Doubs »… dans les plans des autres métiers : ce sont des repères pour le visiteur, jamais présentés comme des implantations.

## Choix de la refonte du début décembre 2026 (modifiables)
- Accueil réordonné et raccourci (−13 % de hauteur sur mobile) : hero avec les trois offres et la maquette gratuite visibles dès le premier écran → expertises → maquette gratuite (section claire) → tarifs → ancrage local → méthode courte → FAQ (6 questions) → appel final. Aucun texte supprimé du site : la méthode détaillée et les autres questions restent sur la page Création de sites.
- Le surtitre fait partie du titre H1 sur l'accueil (« Agence web · Doubs (25) »), les tarifs et le contact, pour mieux décrire la page sans changer les textes.
- Page Maquette gratuite : le formulaire suit directement l'en-tête (avant : 2 750 px de défilement sur mobile).
- Barre d'action fixe sur mobile (« Appeler » / « Maquette gratuite ») ; masquée sur Contact et Maquette gratuite.
- Dépendances non mises à jour : versions actuelles sans vulnérabilité connue (`pnpm audit` : 0) ; une montée de version n'apportait rien de mesurable et ajoutait un risque.

## Limites rencontrées pendant la réalisation
- Les sites de référence M-Access et Okato n'étaient pas accessibles depuis l'environnement de travail (noms de domaine introuvables) : ils n'ont pas pu être analysés directement.
- Pas d'accès à des banques d'images ni à des outils de volumes de mots-clés : visuels dessinés en code et priorisation SEO qualitative.
- Tests réalisés dans Chromium (desktop, tablette, mobile émulés) ; un test sur appareils réels (Safari iOS notamment) reste à faire.
