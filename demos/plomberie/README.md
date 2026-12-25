# Chaudeau — plomberie et chauffage

> Projet conceptuel — Maquette de démonstration réalisée par WEBPRO AGENCY. Entreprise fictive.

**Nom** « Aqua Confort », proposé au départ, est déjà porté par de vraies entreprises. Chaudeau réunit les deux métiers : chaud et eau.
**Signature** « Votre confort, en toute confiance. »
**Identité** bleu d’eau, marine et cuivre ; Gabarito pour les titres, Atkinson Hyperlegible Next pour le texte (dessinée pour être lisible par tous) ; coude de tuyau comme motif.

## Pages

| Adresse | Contenu |
| --- | --- |
| `/` | L’eau qui se retire, la maison des problèmes, les bons gestes, la zone |
| `/services` | Sept services, chacun avec un conseil utile |
| `/realisations` | La pièce finie et ce qu’il y a derrière le mur (photographies d’illustration, annoncées comme telles) |
| `/entreprise` | Qui vient, de l’appel à la facture, ce que l’artisan ne fait pas |
| `/devis` | Demande de devis avec photographies |
| `/contact` | Le numéro en très grand, les horaires, la zone |
| `/a-propos-de-la-demonstration` | Ce qui est fictif, crédits des photographies |

## Fonctionnalités

- Maison en coupe : on touche son problème, le tuyau concerné s’allume et la réponse s’ouvre (liste sur ordinateur, fiches à glisser sur téléphone).
- « Voir derrière le mur » : les canalisations apparaissent sur la photographie, avec leurs explications.
- Phrase à compléter sur l’accueil, reprise dans la demande de devis.
- Devis : jauge des réponses, jusqu’à quatre photographies prévisualisées sur l’appareil, erreurs expliquées, récapitulatif modifiable. **Simulé** : rien n’est envoyé, les photographies ne quittent pas l’appareil, et la page le dit.
- Bouton « Appeler » toujours présent sur téléphone (numéro fictif).

## Animations

L’eau remplit l’écran puis se retire, le titre change de couleur au niveau de l’eau ; les photographies se vident de la même façon ; le tuyau des services se remplit à la lecture.
Tout est en CSS, sans bibliothèque. Avec « réduire les animations », tout est affiché immédiatement.

## Lancer, construire

Node 22 et pnpm 10. Le dossier se suffit à lui-même.

```bash
cd demos/plomberie
pnpm install
pnpm dev       # http://localhost:4303
pnpm check     # contrôle des types puis construction
pnpm build     # site statique dans dist/
pnpm preview   # sert dist/ sur http://localhost:4303
```

## En ligne

Adresse provisoire : https://demo-chaudeau.vercel.app (projet Vercel `demo-chaudeau`, dossier racine `demos/plomberie`, déploiement lancé à la main, sans construction automatique à chaque envoi).

Le site est entièrement statique : le dossier `dist/` se pose sur n’importe quel hébergement. Sur Vercel, créer un projet séparé avec `demos/plomberie` comme dossier racine ; `vercel.json` est prêt.
Renseigner alors `SITE_URL=https://…` (adresse définitive) avant la construction : l’adresse canonique et l’image de partage absolue ne sont écrites qu’à cette condition.
Le site reste en `noindex` : une entreprise fictive n’a rien à faire dans les résultats de Google.
