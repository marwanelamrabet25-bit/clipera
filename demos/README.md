# Démonstrations WEBPRO AGENCY

Trois sites vitrines conceptuels, chacun indépendant : son dossier, ses dépendances, sa construction, son déploiement.

> Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.

| Site | Secteur | Dossier | En local | En ligne (adresse provisoire) |
| --- | --- | --- | --- | --- |
| Maison Éléane | Restaurant | [`restaurant`](restaurant/README.md) | http://localhost:4301 | https://demo-maison-eleane.vercel.app |
| Atelier Noir | Salon de coiffure | [`coiffure`](coiffure/README.md) | http://localhost:4302 | https://demo-atelier-noir.vercel.app |
| Chaudeau | Plomberie et chauffage | [`plomberie`](plomberie/README.md) | http://localhost:4303 | https://demo-chaudeau.vercel.app |

Technique commune : [Astro](https://astro.build) (pages statiques, images AVIF et WebP, polices hébergées avec le site). Aucune composition graphique n’est partagée, aucune bibliothèque d’animation n’est chargée.

## Règles à garder

- La mention du projet conceptuel reste en haut et en bas de chaque page.
- Aucun avis, client, chiffre, certification ni chantier inventé présenté comme vrai.
- Les numéros viennent des plages réservées à la fiction par l’Arcep ; les adresses e-mail finissent en `.example`.
- Les formulaires n’envoient rien : la politique de sécurité de chaque page interdit toute connexion sortante (`connect-src 'none'`).
- Les photographies viennent de Pexels (licence gratuite, usage commercial permis, attribution facultative). Identifiants et liens : `src/photos/sources.json` et page « à propos » de chaque site. Aucune image n’est commune à deux sites.

## Sur le site WEBPRO AGENCY

`catalogue/catalogue.json` contient pour chaque site : nom, secteur, description, images de présentation (ordinateur et téléphone), mention « conceptuel » et adresse (`url`, provisoire pour l’instant).
Le site montre les trois démonstrations sur l’accueil et la page Création de sites. Leur nom, leur adresse et leur mention se règlent dans `apps/webpro/src/content/demos.ts` ; leurs captures se refont avec `node scripts/demos.cjs` depuis `apps/webpro` (les trois sites construits et lancés).

## Outils

| Commande (depuis `demos/`) | Rôle |
| --- | --- |
| `python3 outils/photos.py <site> [nom…]` | Télécharge, recadre et étalonne les photographies décrites dans `sources.json` (Pillow) |
| `python3 outils/typographie.py <site> [--verifie]` | Espaces insécables du français |
| `node outils/couvertures.cjs [site…]` | Refait les images du catalogue (sites construits et lancés) |
