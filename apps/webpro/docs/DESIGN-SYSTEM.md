# Design system — WEBPRO AGENCY

Mis à jour le 25 décembre 2026. Ce document décrit ce qui est réellement en place dans le code.

## 1. Direction artistique

### L'idée : la feuille blanche
Le site est noir ; **la feuille blanche appartient au client**. Elle n'apparaît que pour ce qui le concerne : le plan de sa page, les questions de son métier, le contenu de sa prestation, sa demande de maquette. On comprend donc sans légende qui parle : le noir est l'agence, le blanc est le projet du visiteur.

Le visuel principal n'est pas une image décorative : c'est un **plan de page qui change avec le métier choisi** (« Vous êtes : Artisan, Commerce, Restaurant… »). Il montre ce que l'agence fait (décider quoi dire, dans quel ordre, avec quel bouton) sans inventer de client.

### Le rôle du bleu
Le bleu ne décore jamais. Il a trois emplois, pas un de plus :
1. **l'action** : boutons, liens, champs actifs ; le grand bloc bleu de fin de page est l'action principale du site, appeler ;
2. **l'annotation** : repères numérotés sur les plans, soulignement d'une idée ;
3. **la position** : page active, étape en cours, commune de l'agence sur la carte.

### Le trait d'orbite
Le mouvement circulaire du W du logo devient un soulignement tracé à la main. Il n'existe qu'à deux endroits : sous « à sa hauteur » (accueil) et sous « à la hauteur » (À propos). Ailleurs, il perdrait son sens.

### Ce que le site s'interdit
- cartes identiques répétées, badges et pastilles décoratives, boutons en forme de pilule ;
- halos, dégradés d'ambiance, verre dépoli (seul l'en-tête est flouté au défilement, pour la lisibilité), grain, particules, 3D ;
- numérotation « 01, 02, 03 » décorative et petites capitales en chasse fixe : un numéro n'apparaît que s'il y a un ordre réel (étapes, repères) ;
- titres bicolores, animations en boucle, chiffres, avis ou logos inventés ; un site fictif n'est montré que s'il existe vraiment en ligne et s'il est annoncé comme une démonstration.

### Références étudiées
| Référence | Ce qui en a été retenu (principes, pas d'interface copiée) |
| --- | --- |
| **Locomotive** (Montréal) | Typographie de grande taille comme élément graphique principal ; beaucoup d'espace. |
| **BASIC/DEPT** | Affirmation par le contenu plutôt que par la vignette. |
| **Ex Nihilo** (Paris) | Le mouvement au service du récit ; détails soignés au survol. |
| **Awwwards** (sélections) | Hiérarchies très contrastées, grilles visibles. |
| **M-Access, Okato** (références locales) | Domaines introuvables depuis l'environnement de travail : aucune analyse directe. Repère de substitution : les sites d'agences du Doubs présents dans les annuaires. |

## 2. Système graphique

### Palette
| Jeton | Couleur | Usage |
| --- | --- | --- |
| `ink` | `#050608` | Fond principal, texte sur blanc et sur bleu |
| `ink-2` | `#0B0E14` | Champs, surfaces |
| `ink-3` | `#101722` | Surfaces élevées |
| `night` | `#141923` | Colonne du pack, encadrés, emplacements de photo |
| `paper` | `#F7F9FC` | Titres, texte important, feuille blanche |
| `mist` | `#B7C0CE` | Texte courant sur noir (11:1) |
| `slate` | `#8994A4` | Légendes sur noir (6,6:1) |
| `electric` | `#087BFF` | Action, annotation, position |
| `glow` | `#00A8FF` | Survol, focus clavier |
| `deep` | `#064FCB` | Accents et focus sur fond blanc |

**Contraste** : le texte posé sur le bleu est toujours noir plein (5,1:1) ; le blanc sur ce bleu n'atteint que 3,9:1.

**Trois ambiances** (classes dans `globals.css`)
- `.tone-light` : section blanche ;
- `.sheet` : formulaire posé sur blanc. Les composants gardent leurs classes, seuls les jetons de couleur changent ;
- `.tone-blue` : fin de page, avec focus et sélection lisibles sur le bleu.

### Typographie
Une seule police : **Manrope** variable, auto-hébergée (25 Ko) et préchargée. Ses formes géométriques répondent au mot-symbole du logo, ses chiffres sont lisibles et elle supporte un interlettrage serré en grande taille. La hiérarchie vient de la taille et de la graisse, pas d'une seconde police.

**Polices de remplacement calibrées** : tant que Manrope n'est pas arrivée, le texte s'affiche avec Arial (iPhone, ordinateur) ou Roboto (Android), ajustées aux largeurs de Manrope (`ManropeRepli`, `ManropeRepliAndroid`). Le texte est lisible tout de suite et rien ne bouge au changement. Si la police change un jour, ces pourcentages sont à remesurer.

**Largeurs de texte : `measure-N`, jamais l'unité `ch`.** `ch` est la largeur du zéro de la police *affichée* : elle change à l'arrivée de Manrope et fait bouger les lignes. `measure-54` limite un texte à environ 54 caractères, quelle que soit la police (`--ch`, dans `globals.css`).

**Titres composés, pas subis.** Une ligne de titre ne se termine pas sur un petit mot (de, à, une, votre), sauf si l'écran est trop étroit pour faire autrement :
- titres de page : groupes de mots dans `title` (`page-hero`) ; `br` choisit le retour à la ligne par taille d'écran, `tight` colle deux groupes (« Pierrefontaine- » + « les-Varans ») ;
- titres de section : `Group` (`ui/typo`) garde un groupe de mots entier tant qu'il tient sur la ligne et le laisse se couper sinon. Pas d'espaces insécables en série : elles débordent quand le visiteur agrandit le texte ;
- titres venus des contenus (articles, questions) : `titleGroups` et `TitleText` rattachent d'eux-mêmes chaque petit mot au mot suivant, y compris pour un futur article ;
- quand une ligne ne manque sa place que de quelques pixels, `titleClassName` (`PageHero`) ajuste la taille sur l'écran concerné : même coupe à toutes les largeurs (créations de sites, maquette gratuite) ;
- Nom de commune coupé en fin de ligne (« Pierrefontaine- » / « les-Varans ») : `tight`, jamais `br` au milieu du nom (Google y lirait une espace). La coupe se règle par la largeur du titre (`titleClassName`), identique avec la police de secours pour que la page ne bouge pas.
- `ColonTitle` coupe d'abord après les deux-points, `ServiceTitle` après le premier mot (« Gestion / des réseaux sociaux ») ;
- `KeepWords` ne coupe jamais Pierrefontaine-les-Varans, WEBPRO AGENCY ni le nom des offres ; dans un paragraphe écrit à la main : `WEBPRO&nbsp;AGENCY` ;
- listes courtes : `text-balance`, pour ne pas laisser un mot seul sur la dernière ligne.

| Utilitaire | Taille (fluide) | Interligne | Usage |
| --- | --- | --- | --- |
| `t-h1` | 34 → 66 px | 1,02 | Titres de pages (l'accueil a sa propre taille, jusqu'à 72 px) |
| `t-h2` | 28 → 54 px | 1,05 | Titres de sections |
| `t-h3` | 22 → 32 px | 1,15 | Sous-titres |
| `t-lead` | 18 → 22 px | 1,55 | Chapôs |
| corps | 17 px | 1,65 | Texte courant (lignes ≤ 66 caractères) |
| petit | 14 à 15 px | — | Légendes et mentions, jamais moins |

Typographie française : espaces insécables avant `? ! : ;`, dans les guillemets, et apostrophes courbes (`python3 scripts/fr-typo.py src`, à relancer après toute modification de texte).

### Grille et espacements
- Conteneur de 1472 px au plus, marge fluide `clamp(20px, 4vw, 56px)`.
- 4 colonnes sur téléphone, 12 dès 768 px.
- Sections : 80 px d'air sur téléphone, 112 à 128 px sur ordinateur, séparées par un filet ou un changement d'ambiance.
- Compositions asymétriques alignées à gauche ; aucun grand titre centré.
- Cibles tactiles : 48 px au moins pour les boutons, 32 px pour les liens isolés.

### Visuels
Hors démonstrations, tous les visuels sont **dessinés en code** à partir des textes de `src/content/metiers.ts` : plan de page, trois formats de publication, déroulé d'une vidéo, aperçu Google. Les emplacements de photo portent la grille de cadrage d'un appareil et le nom de la photo à fournir : c'est une consigne, pas une fausse photo. Les visuels s'adressent au visiteur (« Votre entreprise ») et ne représentent jamais une entreprise.

Photographies à venir (portrait, coulisses, projets clients) : lumière naturelle, cadrages serrés sur les mains et les matières, tons neutres ; pas de banque d'images.

## 3. Composants

### Plans et métiers — `components/metiers/`
| Composant | Rôle |
| --- | --- |
| `metier-picker` | Sélecteur « Vous êtes… » en boutons radio (clavier et lecteurs d'écran compris) |
| `metier-select` | Le même choix dans une phrase, en liste déroulante native |
| `page-plan` | Le plan de page. Sa forme dépend de **sa** largeur : page de téléphone sous 28 rem, page d'ordinateur au-dessus |
| `live-plan` | Le plan relié au métier, au nom et à la commune saisis |
| `annotated-plan` | Le plan avec sept repères qui renvoient à la liste de ce que comprend un site |
| `post-trio`, `reel-storyboard` | Trois formats de publication ; déroulé d'une vidéo de quinze secondes |
| `search-preview` | Aperçu d'un résultat Google, avec son explication |
| `demo-link` | Sous le plan de l'accueil : le site de démonstration du métier choisi, sinon un renvoi vers les trois ; hauteur constante |

Le choix du visiteur est gardé dans l'onglet (`src/lib/project-store.ts`), préremplit la demande de maquette, n'est jamais envoyé tout seul et disparaît à la fermeture de l'onglet.

### Démonstrations — `components/demos/`
| Composant | Rôle |
| --- | --- |
| `demo-strip` | Une seule rangée : un site vu sur ordinateur (deux colonnes), deux vus sur téléphone (une colonne chacun), à la même hauteur. Sur téléphone, le premier prend toute la largeur. Ce sont les seules photographies du site : elles apportent la couleur, le reste de la page n'en ajoute pas |

### Offres — `components/offers/`
| Composant | Rôle |
| --- | --- |
| `pricing-table` | Un seul tableau : chaque prestation à l'unité, puis dans le pack. Paiement unique et mensuel ne sont jamais additionnés |
| `price-statement` | Le prix d'une prestation en très grand, sur sa page |
| `offer-cards` | Contenu détaillé des offres, option de maintenance, note de bas de tableau |
| `mockup-offer`, `project-starter` | Maquette gratuite sur l'accueil : trois champs qui composent un premier plan |

### Structure — `components/layout/` et `components/ui/`
| Composant | Rôle |
| --- | --- |
| `header`, `mobile-nav` | Menu accessible (clic, clavier, Échap, focus piégé et rendu) |
| `mobile-action-bar` | « Appeler » et « Maquette gratuite » sous 1024 px ; se retire devant un formulaire ou le pied de page |
| `page-hero` | En-tête des pages : fil d'Ariane, H1, chapô, actions et, à droite, ce qui aide à décider |
| `essentials`, `steps` | L'essentiel d'une offre en quatre lignes ; étapes numérotées |
| `typo` | `Group`, `TitleText`, `ServiceTitle`, `ColonTitle`, `KeepWords` : coupures de ligne choisies |
| `button` | Boutons rectangulaires (rayon 3 px) et liens fléchés ; la flèche suit toujours le dernier mot |
| `closing-cta` | Fin de page bleue : le numéro de téléphone composé dans toute la largeur |
| `faq` | `<details>` natif : fonctionne sans JavaScript |
| `honest-note` | « Ce que nous ne promettons pas » |
| `founder` | Masqué tant que nom, photo et présentation ne sont pas fournis (`config/site.ts`) |

### États
- Survol : couleur, soulignement, flèche qui avance.
- Focus clavier : contour de 2 px décalé de 3 px (bleu clair sur noir, bleu profond sur blanc, noir sur bleu) ; lien « Aller au contenu ».
- Formulaire : message explicite sous le champ, `aria-invalid`, focus porté sur la première erreur ; la confirmation n'apparaît que si l'email est réellement parti. Après un refus, toute la saisie est conservée.
- Texte agrandi à 200 % ou espacement élargi par le visiteur : rien n'est coupé, les cadres s'allongent et le grand numéro passe à la ligne.

## 4. Mouvement
Une animation sert à **orienter** (d'où vient le menu, quel mot a changé), à **relier** (la frise de la méthode) ou à **confirmer** (survol, envoi). Aucune ne retient le contenu, aucune ne tourne en boucle.

| Élément | Animation | Durée |
| --- | --- | --- |
| Titre de page | Mots qui montent derrière un masque, déjà partiellement visibles à la première image | 0,75 s |
| Chapô et actions | Apparition depuis une opacité de 20 %, jamais depuis zéro : le texte compte dès le premier affichage | 0,6 s |
| Trait d'orbite | Le trait se dessine une fois | 0,9 s |
| Sections | Fondu et 1,1 rem de montée à l'entrée dans l'écran | 0,62 s |
| Plan de page | Au changement de métier, seuls les mots se remplacent | 0,32 s |
| Méthode détaillée | Fil de progression lié au défilement | continu |
| Menus, barre d'action | Rideau, glissement | 0,24 à 0,42 s |
| Changement de page | Transition native du navigateur | 0,16 / 0,38 s |

Technique : CSS, un seul `IntersectionObserver` (`components/ui/reveal-observer.tsx`) et les View Transitions natives. Aucune bibliothèque d'animation. Sans JavaScript, tout est visible ; `prefers-reduced-motion` coupe tous les mouvements.
