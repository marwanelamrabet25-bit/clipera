# Checklists de publication

Mis à jour le 24 décembre 2026. Une case cochée est faite **et** vérifiée ; les autres attendent une action, presque toujours sur un compte extérieur (Google, Resend, IONOS).

## 1. Avant la mise en ligne

### Contenus et informations
- [ ] Relire tous les textes (accueil, services, à propos, FAQ, articles) et valider chaque formulation.
- [x] `src/config/legal.ts` : identité de l'exploitant et directeur de la publication (Marwane Lamrabet), hébergeur.
- [ ] Compléter `src/config/legal.ts` : statut, SIREN/SIRET, immatriculation, TVA, adresse, téléphone de l'hébergeur.
- [ ] Compléter dans la politique de confidentialité : garanties de transfert hors Union européenne et durée de conservation retenue (les prestataires y sont : Vercel, Resend, Google).
- [ ] Confirmer le code postal (25510) dans `src/config/site.ts`.
- [ ] Renseigner les URL des réseaux sociaux (Instagram, Facebook, TikTok) dans `src/config/site.ts`, ou les laisser vides.
- [ ] Valider la grille tarifaire (`src/config/offers.ts`) : mention TVA (`vatNote`), quantités réseaux sociaux, conditions d'engagement, statut de WEBPRO CARE.
- [ ] Rédiger les conditions générales de vente.
- [ ] Définir le processus de traitement des demandes de maquette gratuite.
- [ ] Valider l'engagement du formulaire (« ni cédées ni utilisées à d'autres fins »).
- [ ] Fournir le logo en SVG si disponible et remplacer les fichiers de `public/brand/`.
- [ ] (Facultatif, recommandé) Fournir nom, rôle, photo et courte présentation de la personne derrière l'agence : renseigner `founder` dans `src/config/site.ts` pour afficher le bloc « Qui est derrière WEBPRO AGENCY ».

### Technique
- [x] Acheter / choisir le nom de domaine : **webproagency.fr** (IONOS), branché sur Vercel (`www` principal).
- [x] Créer le compte Resend avec webproagency25@gmail.com, ajouter `RESEND_API_KEY` dans Vercel et redéployer (fait le 5 décembre 2026 ; test réel des deux formulaires : emails reçus).
- [ ] Domaine `webproagency.fr` au statut *Verified* dans Resend (enregistrements DNS chez IONOS), puis `CONTACT_FROM_EMAIL` et, si souhaité, `CONTACT_AUTOREPLY=true` dans Vercel, et redéployer.
- [x] Demande de test réelle depuis chaque formulaire (5 décembre 2026) : emails reçus. À refaire après chaque changement d'expéditeur.
- [x] HTTPS et redirection de `webproagency.fr` vers `www.webproagency.fr` (5 décembre 2026).
- [x] `robots.txt` autorise l'indexation et `sitemap.xml` liste 12 adresses au bon domaine (vérifié en ligne le 24 décembre 2026).
- [ ] Après la prochaine mise en ligne : `https://webpro-agency.vercel.app` doit renvoyer vers `https://www.webproagency.fr`.
- [ ] Lancer `scripts/qa.mjs` et `scripts/e2e.cjs` sur l'URL de production.
- [ ] Tester sur un vrai iPhone et un vrai Android (menu, formulaire, appel en un toucher).
- [ ] Tester l'aperçu de partage d'une page (envoi du lien dans une messagerie).
- [ ] Contrôler les données structurées avec l'outil de test des résultats enrichis de Google et le validateur schema.org.

### Rendre le site public (une fois les points ci-dessus réglés)
- [x] Le site s'ouvre sans compte Vercel.
- [x] Domaine : Vercel → **Settings** → **Domains** → `www.webproagency.fr` (principal) et `webproagency.fr` (redirection 308) ; DNS IONOS : A `@` → `216.198.79.1`, CNAME `www` → valeur donnée par Vercel. Vérifié le 5 décembre 2026 (HTTPS actif).
- [x] Définir `NEXT_PUBLIC_SITE_URL=https://www.webproagency.fr` (Production) puis redéployer : le site devient indexable (robots.txt, balise robots, sitemap au bon domaine).

## 2. Google Search Console
- [ ] Se connecter sur search.google.com/search-console avec le compte Google de l'agence.
- [ ] Ajouter une propriété **Domaine** (validation par enregistrement DNS TXT chez le registrar) — recommandé, couvre http/https et www. À défaut, propriété « préfixe d'URL » validée par balise meta : renseigner `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` dans Vercel et redéployer.
- [ ] Envoyer le sitemap : `https://www.webproagency.fr/sitemap.xml` (dans Search Console, saisir simplement `sitemap.xml`).
- [ ] Inspecter l'URL de l'accueil et demander l'indexation ; idem pour les deux pages services, `/tarifs` et `/maquette-gratuite`.
- [ ] Vérifier après quelques jours : pages indexées, ergonomie mobile, Core Web Vitals, absence d'erreurs.
- [ ] Ajouter un second utilisateur propriétaire (sécurité d'accès).
- [ ] Suivi mensuel : rapport « Performances » filtré sur les requêtes contenant « Doubs », « Pierrefontaine », les noms des bassins ; repérer les pages en position 8–20 à enrichir.
- [ ] Bing Webmaster Tools : importer la propriété depuis Search Console, envoyer le même sitemap.

## 3. Google Business Profile (fiche d'établissement)
> Important : si l'agence travaille depuis une adresse privée et **ne reçoit pas de clients** à cette adresse, il faut créer la fiche comme **établissement de zone de service** et **masquer l'adresse**. Ne jamais publier une fausse vitrine, une adresse fictive ou une domiciliation non autorisée par les règles de Google (voir l'aide « Règles concernant la représentation de votre établissement »).

**État : fiche terminée, deux avis reçus** (indiqué par toi le 24 décembre 2026 ; la fiche n'a pas été consultée depuis le projet). Les points ci-dessous servent de contrôle.

- [x] Vérifier l'éligibilité selon les règles Google en vigueur au moment de la création.
- [x] Créer la fiche sur business.google.com avec le nom exact « WEBPRO AGENCY » (sans ajouter de mots-clés au nom).
- [ ] Catégorie principale pertinente (par ex. « Concepteur de sites Web » ou « Agence de marketing » selon la liste proposée), catégories secondaires seulement si justifiées.
- [ ] Zone desservie : le Doubs et/ou les principales communes (sans limiter artificiellement).
- [ ] Téléphone `07 68 35 50 56`, site internet, horaires réels (ou « sur rendez-vous »).
- [ ] Description fidèle (750 caractères max.), reprenant l'ancrage Pierrefontaine-les-Varans et le Doubs.
  Texte prêt à coller (643 caractères, sans prix ni lien, conformément aux règles des descriptions Google) :
  > WEBPRO AGENCY est une agence digitale basée à Pierrefontaine-les-Varans, dans le Doubs. Nous accompagnons les entreprises, artisans, commerçants et indépendants dans leur présence en ligne : création de sites internet vitrines (design personnalisé, adapté au mobile, formulaire de contact, optimisation SEO de base) et gestion des réseaux sociaux (publications, visuels, montage vidéo, Reels et contenus courts). Avant de vous décider, vous pouvez découvrir gratuitement une première maquette de votre futur site. Nous travaillons avec les professionnels de Pierrefontaine-les-Varans, du Haut-Doubs et de tout le département.
- [ ] Logo, photo de couverture, quelques visuels réels (pas d'exemples fictifs présentés comme des réalisations clients).
- [ ] Valider la fiche (procédure de validation imposée par Google).
- [x] Demander des avis **uniquement** à de vrais clients, après une prestation (deux avis au 24 décembre 2026).
- [ ] Répondre à chaque avis.
- [ ] Relier le site à la fiche : copier le lien de la fiche (bouton « Partager ») pour ajouter « Voir nos avis sur Google » et le déclarer dans les données structurées (`sameAs`). Ne pas recopier les avis ni publier de note en données structurées : Google n'affiche pas les étoiles qu'une entreprise se donne sur son propre site.
- [ ] Publier régulièrement des actualités sur la fiche (nouvelle réalisation, article de conseil).
- [ ] Vérifier que nom, téléphone et site sont strictement identiques sur le site, la fiche, les réseaux et les annuaires.

## 4. Après la mise en ligne (premier trimestre)
- [ ] Inscription dans quelques annuaires pertinents (Pages Jaunes, CCI, annuaires communaux / intercommunaux).
- [ ] Liens depuis les réseaux sociaux de l'agence vers le site.
- [ ] Première vraie réalisation publiée (avec accord écrit du client) : recréer alors une page réalisations.
- [ ] Bilan Search Console à 4 et 8 semaines : ajuster titles et contenus selon les requêtes réelles.
- [ ] Mettre à jour `docs/SEO-LOCAL.md` avec les données réelles (impressions, clics, requêtes).

## 5. Mesures de performance et derniers contrôles

Mesures du 24 décembre 2026, en local, sur la version de production compressée comme chez l'hébergeur (Brotli). « Avant » : la version en ligne ce jour-là. Aucune autre tâche ne tournait pendant les mesures.

### Vitesse sur un téléphone moyen, réseau et processeur réellement ralentis
4G lente et processeur quatre fois plus lent, médiane de 3 passages.

| Page | Affichage principal (LCP) | Réaction à un toucher (INP, laboratoire) | Poids total |
| --- | --- | --- | --- |
| Accueil | 1,85 → **0,96 s** | 136 → 88 ms | 261 → 238 Ko |
| Création de site | 1,80 → **0,96 s** | 176 → 104 ms | 258 → 237 Ko |
| Réseaux sociaux | 1,87 → **0,95 s** | 144 → 88 ms | 254 → 234 Ko |
| Contact | 1,60 → **0,87 s** | 80 → 88 ms | 260 → 240 Ko |
| Tarifs | 1,62 → **0,87 s** | 96 → 88 ms | 243 → 223 Ko |
| Maquette gratuite | 1,61 → **0,90 s** | 80 → 80 ms | 249 → 227 Ko |

Décalage de mise en page (CLS) : 0,001 au plus sur ces pages ; Lighthouse relève 0,017 sur l'accueil. Repères de Google : LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. L'INP réel dépend des visiteurs : il ne se lit que dans Search Console ou PageSpeed Insights, quand le trafic suffit.

### Lighthouse mobile, performance
| Page | Ralentissement appliqué | Ralentissement simulé (celui de PageSpeed Insights) |
| --- | --- | --- |
| Accueil | 95 → 97 | 95 → 93 |
| Création de site | 95 → 93 | 96 → 92 |
| Réseaux sociaux | 93 → 97 | 95 → 91 |
| Contact | 96 → 96 | non mesuré |

Accessibilité 100, SEO 100. Bonnes pratiques : 96 en local, à cause du script de statistiques Vercel qui n'existe qu'en ligne.

**Pourquoi la note simulée perd 2 à 4 points alors que les pages s'affichent deux fois plus vite.** Les styles sont placés dans la page (`experimental.inlineCss`) : le premier affichage n'attend plus de second fichier. La simulation compte alors dans le « temps bloqué » un démarrage du code qui, avant, passait inaperçu parce qu'il avait lieu avant l'affichage. Trace à l'appui, les tâches longues ont baissé (415 → 260 ms sur « Création de site »). Choix assumé : la vitesse vue par le visiteur avant la note.

### Ajout des démonstrations (25 décembre 2026)
Lighthouse mobile (ralentissement simulé, un passage) : accueil 94, Création de site 91 ; ordinateur 100 et 100 ; accessibilité et SEO 100. Les trois captures pèsent 33 Ko sur un téléphone. `pnpm qa` : 13 pages, aucun problème ; `pnpm e2e` : 47 sur 47 ; axe : 0 défaut sur les trois pages modifiées.

### Contrôles passés sur la version du 24 décembre
- [x] Types, règles de code et compilation de production : aucune erreur.
- [x] `pnpm qa` : 13 pages × 10 largeurs (320 à 1920 px), 17 liens internes et ancres ; aucun problème. Décalage à l'arrivée tardive de la police : 0,038 au plus (limite fixée à 0,05).
- [x] `pnpm e2e` : 29 parcours sur 29.
- [x] `pnpm serp` : 12 titres et descriptions, aucun coupé dans l'aperçu Google.
- [x] Accessibilité automatique (axe) : 0 défaut sur 13 pages, téléphone et ordinateur.
- [x] Texte agrandi à 200 % et espacement élargi : aucun contenu coupé. À 320 px avec l'espacement élargi, quelques pages défilent de 4 à 36 px vers la droite (grand prix, tableau d'article).
- [x] Envoi des formulaires face à une fausse messagerie locale : 47 vérifications sur 47. Destinataire, adresse de réponse, contenu échappé, refus et panne sans faux message de succès, saisie conservée.
- [x] Aucune clé ni adresse d'envoi dans les fichiers livrés au navigateur.
- [x] Contrôle visuel des 13 pages entières à 390, 820 et 1440 px, et des premiers écrans à 320, 430, 768, 1024, 1280 et 1920 px.
- [ ] Safari et vrai iPhone : **non testés** (seul Chromium est disponible ici).
- [ ] Envoi réel depuis le site en ligne : à refaire après la mise en ligne.

### À retenir pour la suite
- Une largeur de texte en `ch` ou un titre qui change de nombre de lignes à l'arrivée de la police fait bouger toute la page (jusqu'à 0,22 pendant ce chantier). `pnpm qa` le détecte désormais ; utiliser `measure-N`.
- Un formulaire se teste jusqu'à la messagerie, pas jusqu'au message de succès : c'est ainsi qu'a été trouvée la perte du budget choisi après un envoi refusé.

## 6. Outils : ce qui est en place, ce qui dépend de toi

| Outil | État | Ce qu'il reste à faire |
| --- | --- | --- |
| Vercel Web Analytics | ✅ Actif depuis le 20 décembre 2026, sans cookie | Consulter Vercel → webpro-agency → Analytics |
| Balise Google (Analytics) | Prête, après accord du visiteur | Site → « Tout accepter », puis Google Analytics → Rapports → Temps réel |
| Google Search Console | Emplacement prêt : `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Récupérer la valeur `google-site-verification`, la mettre dans Vercel, redéployer (ou validation DNS chez IONOS) |
| Bing Webmaster Tools | — | Importer depuis Search Console |
| PageSpeed Insights (pagespeed.web.dev) | Rien à installer | Tester l'accueil et les deux pages services après chaque mise en ligne importante |
| Test des résultats enrichis de Google | Rien à installer | Tester une page service après la mise en ligne |
| Fiche Google Business Profile | ✅ Terminée, deux avis (indiqué par toi le 24 décembre 2026) | Transmettre le lien de la fiche, répondre aux avis (§ 3) |

Aucun identifiant fictif n'est présent dans le code : une variable vide n'ajoute rien à la page.
