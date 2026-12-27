# Être trouvé sur Google

Le site est prêt pour les moteurs de recherche. Il manque une chose : le nom de domaine. Tant que l’adresse est provisoire (`…vercel.app`), inutile de déclarer le site à Google : il faudrait recommencer ensuite.

## Le jour du nom de domaine

Suivre d’abord l’étape 1 de [MISE_EN_SERVICE.md](MISE_EN_SERVICE.md). Tout découle ensuite d’un seul réglage, `NEXT_PUBLIC_SITE_URL` : adresses de référence, plan du site, aperçus de partage, données pour Google. Vérifier alors :

- `https://votre-domaine.fr/robots.txt` et `/sitemap.xml` affichent la nouvelle adresse ;
- l’ancienne adresse en `vercel.app` renvoie vers la nouvelle ;
- avec et sans `www`, on arrive au même endroit (Vercel propose le renvoi au moment d’ajouter le domaine).

## Déclarer le site dans Google Search Console

C’est l’outil gratuit de Google qui montre les recherches menant au site. Compter un quart d’heure.

1. Ouvrir https://search.google.com/search-console avec un compte Google qui restera le vôtre.
2. **Ajouter une propriété**, type **Domaine**, puis saisir le nom seul, sans `https://` ni `www`.
3. Google donne une ligne à recopier (`google-site-verification=…`). Chez le vendeur du nom, ouvrir la zone DNS et ajouter un enregistrement de type **TXT** sur le domaine lui-même. Si les DNS sont gérés par Vercel, c’est là qu’il faut l’ajouter.
4. Attendre une heure ou deux, puis cliquer sur **Valider**. Laisser la ligne en place ensuite.
5. Menu **Sitemaps** : saisir l’adresse complète `https://votre-domaine.fr/sitemap.xml`, puis **Envoyer**.
6. Coller l’adresse de l’accueil dans la barre du haut, puis **Demander une indexation**. Recommencer pour chaque article.

Les premières données arrivent après quelques jours. Trois rapports suffisent :

| Rapport | Ce qu’il faut y voir |
|---|---|
| **Performances** | Les recherches qui affichent le site, et celles qui amènent un clic. À lire chaque mois |
| **Pages** | L’accueil, le blog et les articles sont indexés. Les pages de l’application sont « exclues par la balise noindex » : c’est voulu |
| **Signaux Web essentiels** | La vitesse vue par de vrais visiteurs. Vide tant qu’il y a peu de trafic |

Bing propose le même service, https://www.bing.com/webmasters, et sait reprendre les informations de Google.

## Quelle page répond à quelle recherche

Une recherche, une page : deux pages sur le même sujet se font concurrence.

| Page | Recherches visées |
|---|---|
| Accueil | logiciel immobilier, logiciel pour agent immobilier, outil immobilier, gestion d’agence immobilière |
| `/blog/passer-excel-crm-immobilier` | CRM immobilier, passer d’Excel à un CRM |
| `/blog/suivre-ses-mandats-immobiliers` | gestion des mandats, registre des mandats, échéance d’un mandat |
| `/blog/compte-rendu-de-visite-immobiliere` | compte rendu de visite, suivi des clients immobiliers |

« Logiciel immobilier » et « CRM immobilier » sont des recherches disputées, tenues par des éditeurs installés depuis longtemps. Un site neuf n’y sera pas visible avant des mois, et rien ne le garantit. Les articles, plus précis, ont de meilleures chances d’amener les premiers visiteurs. La suite éditoriale est dans [STRATEGIE_EDITORIALE.md](STRATEGIE_EDITORIALE.md).

## Ce qui est en place

| Élément | Où |
|---|---|
| Titre et description propres à chaque page, adresse de référence, aperçu de partage | `src/lib/seo.ts`, textes dans `src/content` |
| Un seul titre principal par page, sous-titres dans l’ordre | vérifié par `e2e/site.test.mjs` |
| Plan du site : accueil, blog, articles. Les pages légales s’y ajoutent quand l’identité de l’éditeur est complète | `src/app/sitemap.ts` |
| `robots.txt` | `src/app/robots.ts` |
| Données structurées : logiciel et prix réels, questions fréquentes, articles, fil d’Ariane. **Aucune note ni aucun avis**, puisqu’il n’y en a pas | `src/lib/seo.ts` |
| Application hors des moteurs, par l’en-tête `X-Robots-Tag: noindex` | `next.config.ts` |
| Liens entre l’accueil, le blog et les articles | textes des articles |
| Images en AVIF et WebP, à la taille de l’écran, avec un texte de remplacement | `public/captures` |

`robots.txt` ne bloque pas l’application exprès : Google doit pouvoir ouvrir la page pour lire l’interdiction d’indexer.

## Vitesse

Mesures du 27 décembre 2026, sur le site construit, avec un téléphone simulé : processeur ralenti quatre fois, réseau à 1,6 Mb/s, 150 ms de délai.

| Mesure | Seuil de Google | Accueil |
|---|---|---|
| Affichage du contenu principal (LCP) | 2,5 s | 1,0 s |
| Stabilité de la page (CLS) | 0,1 | 0,03 |
| Poids chargé à l’ouverture | aucun | 366 Ko, dont 175 Ko de code |

Le délai de réponse aux clics (INP) ne se mesure qu’avec de vrais visiteurs. Ces chiffres sont à confirmer dans Search Console une fois le site fréquenté.

## À éviter

Acheter des liens, copier un article d’un confrère, créer une page par ville avec le même texte, publier chaque semaine pour publier, demander des avis de complaisance. Google le repère, et un agent immobilier aussi.

## Refaire les captures du logiciel

À faire quand un écran montré sur le site a changé. Les captures viennent du vrai logiciel, rempli par un script avec une agence fictive.

```bash
pnpm db:reset && pnpm build     # base locale vide, application construite
pnpm vitrine                    # photographie les écrans, puis écrit public/captures
node scripts/vitrine/partage.mjs  # image d’aperçu des liens partagés
pnpm db:reset && pnpm build     # rend son horloge à la base, publie les images
```

Ajouter le nom d’une ou plusieurs captures après `pnpm vitrine` pour ne refaire que celles-là. Les photos de biens viennent de Pexels, dont la licence permet cet usage : photos n° 27575928, 10855266, 27084991, 37244516, 7546775, 37760317, 7587880, 7147291, 35574723, 19139210, 18414268, 34828573, 7061662 et 2227832.
