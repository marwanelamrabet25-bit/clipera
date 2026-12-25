# Atelier Noir — salon de coiffure

> Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.

**Signature** « Votre style, notre savoir-faire. »
**Identité** noir, blanc cassé, sable ; une seule famille, Archivo, élargie pour les titres ; la coupe en biais des ciseaux comme motif ; photographies en noir et blanc, la couleur n’arrive que lorsqu’on parle de couleur.

## Pages

| Adresse | Contenu |
| --- | --- |
| `/` | Le nom traverse la photographie, la consultation, les prestations, la couleur, la pellicule, la semaine |
| `/le-salon` | Les quatre fauteuils, le déroulé d’une heure, le coin des enfants, les habitudes de la maison |
| `/prestations` | Prix et durées selon la longueur, prestations à additionner |
| `/realisations` | Planche de photographies à filtrer, visionneuse |
| `/contact` | Demande de rendez-vous, horaires, accès |
| `/a-propos-de-la-demonstration` | Ce qui est fictif, crédits des photographies |

## Fonctionnalités

- Longueur des cheveux : tous les prix et toutes les durées suivent.
- Prestations cochées : total en temps et en euros, repris dans la demande de rendez-vous.
- Curseur qui fait entrer la couleur dans la photographie (souris, doigt, clavier).
- Pellicule défilante, filtres et visionneuse au clavier.
- Horaires dessinés à l’échelle, jour en cours signalé.
- Rendez-vous : jours fermés refusés, erreurs expliquées, récapitulatif modifiable. **Simulé** : rien n’est envoyé, aucun rendez-vous n’est pris, et la page le dit.

## Animations

La photographie est coupée en biais et ses deux moitiés se rejoignent ; les titres et les images s’ouvrent sur la même ligne de coupe ; soulignés et menus en biais.
Tout est en CSS, sans bibliothèque. Avec « réduire les animations », tout est affiché immédiatement.

## Lancer, construire

Node 22 et pnpm 10. Le dossier se suffit à lui-même.

```bash
cd demos/coiffure
pnpm install
pnpm dev       # http://localhost:4302
pnpm check     # contrôle des types puis construction
pnpm build     # site statique dans dist/
pnpm preview   # sert dist/ sur http://localhost:4302
```

## En ligne

Adresse provisoire : https://demo-atelier-noir.vercel.app (projet Vercel `demo-atelier-noir`, dossier racine `demos/coiffure`, déploiement lancé à la main, sans construction automatique à chaque envoi).

Le site est entièrement statique : le dossier `dist/` se pose sur n’importe quel hébergement. Sur Vercel, créer un projet séparé avec `demos/coiffure` comme dossier racine ; `vercel.json` est prêt.
Renseigner alors `SITE_URL=https://…` (adresse définitive) avant la construction : l’adresse canonique et l’image de partage absolue ne sont écrites qu’à cette condition.
Le site reste en `noindex` : une entreprise fictive n’a rien à faire dans les résultats de Google.
