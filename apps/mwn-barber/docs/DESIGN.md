# Design system

Objectif : un outil de travail sobre et précis, à l'image d'un salon de barbier soigné. Ce n'est pas une page vitrine.

Ce que l'interface s'interdit :

- dégradés et effets de verre ;
- ombres décoratives et arrondis excessifs ;
- titres démesurés et animations gratuites ;
- émojis dans la navigation ;
- chiffres fictifs et texte de remplissage.

Les jetons sont définis dans `src/app/globals.css` (bloc `@theme` de Tailwind 4) et les composants de base dans `src/components/ui/`.

## Logo

- Fichier officiel conservé **tel qu'il a été fourni** : `public/brand/logo-original.png`, 1254 × 1254 px.
- Versions dérivées, **seulement recadrées de leur marge blanche et redimensionnées**, sans aucune retouche des lettres, des couleurs, des proportions ou du poteau :
  - `logo.webp` (720 px) pour l'interface ;
  - `logo-email.png` (360 px) pour les e-mails.
- Le logo est dessiné sur fond blanc. Il est donc présenté **sur sa propre plaque blanche** dans l'interface sombre, jamais détouré, inversé ou redessiné.
- Les icônes d'application (iPhone, PWA, onglet) sont générées à partir de ce même fichier par `pnpm brand:icons`.
- Si le fichier du logo est absent, le nom « MWN BARBER » est composé en texte : c'est un repli, pas une imitation du logo.

## Couleurs

| Jeton | Valeur | Usage |
|---|---|---|
| `canvas` | `#0a0a0b` | Fond de page (noir profond) |
| `surface` | `#111113` | Cartes, panneaux |
| `raised` | `#18181b` | Survol, éléments en relief |
| `overlay` | `#212125` | Fenêtres, menus |
| `fg` | `#f3f3f0` | Texte principal (blanc cassé) |
| `fg-2` | `#b2b2b7` | Texte secondaire |
| `fg-3` | `#89898f` | Texte tertiaire, libellés (contraste ≥ 4,5:1 sur toutes les surfaces, y compris `overlay`) |
| `metal` | `#9b9ba1` | Détails gris métallisé |
| `line` / `line-strong` | blanc à 7,5 % / 13 % | Filets |
| `red-strong` / `red` | `#d40709` / `#ec3b3e` | Rouge du logo, version éclaircie pour le texte |
| `blue-strong` / `blue` | `#0a69f2` / `#2f78f4` | Bleu du logo, version éclaircie pour le texte |

Le rouge et le bleu sont relevés sur le fichier officiel du logo. Ce sont des **accents porteurs de sens**, jamais décoratifs :

- **rouge** = demande ton attention : demande en attente, compteur d'actions, échec ;
- **bleu** = confirmé ou accepté ;
- **gris** = clos : refusé, annulé, expiré. « Terminé » s'affiche avec une coche.

| Statut | Pastille |
|---|---|
| En attente | Point rouge plein, fond rouge léger |
| Acceptée, attente client | Cercle bleu, fond bleu léger |
| Confirmée | Point bleu plein, fond bleu léger |
| Terminée | Coche grise |
| Refusée, annulée, expirée | Cercle gris, texte atténué |

Le statut est toujours écrit en toutes lettres à côté de la pastille. La couleur n'est jamais le seul indice.

## Typographie

- Une seule famille : **Archivo** (variable, hébergée localement, licence OFL dans `src/fonts/`).
- Texte courant en 15 px. Les champs de saisie sont à 16 px minimum, pour que Safari sur iPhone ne zoome pas au focus.
- `.display` : titres en largeur resserrée (84 %), graisse 620. C'est un rappel de l'enseigne de barbier.
- `.eyebrow` : petites capitales espacées pour les libellés de section.
- `.figure` / `.tnum` : chiffres tabulaires pour les heures, les prix et les statistiques.
- Les boutons d'action principaux sont en capitales, comme le demande le cahier des charges : « ENVOYER MA DEMANDE », « AJOUTER UN RENDEZ-VOUS ».

## Formes et mouvement

- Arrondis : 5 px (`sm`), 7 px (`md`), 12 px (`lg`, réservé aux fenêtres).
- Une seule ombre (`shadow-pop`), réservée aux éléments flottants : fenêtres, menus.
- Animations courtes (160 à 220 ms) uniquement pour l'apparition des fenêtres et des notifications. Elles sont désactivées si l'utilisateur a choisi « réduire les animations ».
- Zones indisponibles du calendrier : hachures discrètes (`.hatch`).

## Composants (`src/components/ui/`)

| Composant | Rôle |
|---|---|
| `Button`, `LinkButton`, `IconButton` | Variantes `primary` (blanc sur noir), `secondary` (contour), `ghost`, `danger`, `accent` (rouge du logo) ; tailles `sm` 32 px, `md` 40 px, `lg` 48 px |
| `Field`, `Input`, `Select`, `Textarea`, `Checkbox`, `Toggle` | Libellé associé au champ, aide, erreur annoncée (`role="alert"`), mention « facultatif » |
| `Card`, `SettingsSection`, `DetailRow` | Surfaces de contenu, sections de réglages, lignes de détail |
| `Dialog` | `<dialog>` natif. Sur iPhone, s'ouvre en feuille depuis le bas ; bouton d'action toujours visible |
| `StatusBadge`, `StatusDot`, `CountBadge` | Statuts et compteurs (voir ci-dessus) |
| `Segmented` | Choix exclusif : jour/semaine/mois, salon/domicile, filtres |
| `Stat` | Chiffre clé, uniquement sur des données réelles |
| `Toast` | Confirmation d'action ou erreur, annoncée aux lecteurs d'écran |
| `EmptyState` | État vide explicite, sans illustration de remplissage |
| `Spinner`, `Skeleton` | Chargement d'un bouton ou d'une liste |

Icônes : une seule bibliothèque (Lucide), même épaisseur de trait partout.

## Mise en page

- **iPhone d'abord**. Dans l'admin :
  - barre d'onglets en bas : Accueil, Demandes (avec le nombre de demandes en attente), un bouton « + » central pour ajouter un rendez-vous, Agenda, et « Plus » pour les autres sections ;
  - zones de touche d'au moins 40 px ;
  - marges de sécurité iOS respectées (`safe-area-inset`).
- **Ordinateur** : barre latérale avec toutes les sections et le bouton permanent « AJOUTER UN RENDEZ-VOUS ».
- Calendrier :
  - vue jour par défaut sur téléphone, semaine sur ordinateur ;
  - glisser-déposer uniquement avec un pointeur précis (souris) ;
  - au doigt, on passe par la feuille « Déplacer ».

  Dans les deux cas, le déplacement est **validé avant d'être enregistré**.
- Espace public : une colonne étroite et centrée. Les étapes de la réservation sont numérotées et chaque étape peut être corrigée.

## Accessibilité

- Contraste vérifié par calcul (formule WCAG) :
  - texte principal, secondaire et tertiaire ≥ 4,5:1 sur les quatre surfaces ;
  - accents rouge et bleu en texte ≥ 4,5:1 sur le fond et les cartes, là où ils sont employés ;
  - au survol, le bouton « danger » passe en texte blanc sur fond rouge léger.
- Contour de focus visible au clavier.
- Libellés explicites sur les boutons d'icône (par exemple « Ajouter un rendez-vous »).
- Messages de statut et d'erreur annoncés (`role="status"`, `role="alert"`).
- Langue de la page : `fr`.
