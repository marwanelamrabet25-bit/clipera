# Maison Éléane — restaurant

> Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.

**Signature** « Une cuisine de saison, le plaisir de se retrouver. »
**Identité** bordeaux, crème, sauge et zeste d’orange ; Young Serif pour les titres, Karla pour le texte ; boutons au double filet, comme une carte imprimée.

## Pages

| Adresse | Contenu |
| --- | --- |
| `/` | Ouverture sur l’assiette, la maison, le marché du mois, quelques plats, images, réservation |
| `/le-restaurant` | La salle, la provenance des produits, une journée heure par heure, bon à savoir |
| `/la-carte` | La carte imprimée, les formules, les boissons |
| `/galerie` | Mur de photographies et visionneuse |
| `/contact` | Demande de réservation, horaires, accès |
| `/a-propos-de-la-demonstration` | Ce qui est fictif, crédits des photographies |

## Fonctionnalités

- Produits de saison : le mois en cours est choisi d’office, les douze sont consultables.
- Plats servis dans l’assiette au survol, vignettes sur téléphone.
- Filtre « sans viande ni poisson » sur la carte.
- Galerie en grand : clavier (flèches, Échap), boutons, légendes.
- Réservation : jours de fermeture refusés, créneaux selon le jour, erreurs expliquées, récapitulatif modifiable. **Simulée** : rien n’est envoyé, aucune table n’est réservée, et la page le dit.

## Animations

L’assiette est servie, puis la table s’éclaire autour d’elle (découpe en ellipse) ; titres posés mot à mot ; menu qui s’ouvre depuis son bouton ; transitions entre pages.
Tout est en CSS, sans bibliothèque. Avec « réduire les animations », tout est affiché immédiatement.

## Lancer, construire

Node 22 et pnpm 10. Le dossier se suffit à lui-même.

```bash
cd demos/restaurant
pnpm install
pnpm dev       # http://localhost:4301
pnpm check     # contrôle des types puis construction
pnpm build     # site statique dans dist/
pnpm preview   # sert dist/ sur http://localhost:4301
```

## En ligne

Adresse provisoire : https://demo-maison-eleane.vercel.app (projet Vercel `demo-maison-eleane`, dossier racine `demos/restaurant`, déploiement lancé à la main, sans construction automatique à chaque envoi).

Le site est entièrement statique : le dossier `dist/` se pose sur n’importe quel hébergement. Sur Vercel, créer un projet séparé avec `demos/restaurant` comme dossier racine ; `vercel.json` est prêt.
Renseigner alors `SITE_URL=https://…` (adresse définitive) avant la construction : l’adresse canonique et l’image de partage absolue ne sont écrites qu’à cette condition.
Le site reste en `noindex` : une entreprise fictive n’a rien à faire dans les résultats de Google.
