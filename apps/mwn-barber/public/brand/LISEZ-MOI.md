# Logo officiel MWN BARBER

| Fichier | Rôle |
| --- | --- |
| `logo-original.png` | Fichier officiel **tel qu'il a été fourni** (1254 × 1254 px, fond blanc). Ne pas modifier. |
| `logo.webp` | Version affichée dans l'application : même image, **seulement recadrée de sa marge blanche** (marge uniforme conservée) et redimensionnée à 720 × 720 px. |
| `logo-email.png` | Même recadrage, 360 × 360 px, pour l'en-tête des e-mails (PNG : compatible avec toutes les messageries). |

Aucune retouche n'est faite sur les lettres, les couleurs, les proportions ou le poteau.
Le logo étant dessiné sur fond blanc (lettres noires, bandes blanches du poteau), il est présenté
sur sa propre plaque blanche dans l'interface sombre ; il n'est jamais détouré ni inversé.

Couleurs relevées sur le fichier officiel : rouge `#d40709`, bleu `#0a69f2`. L'interface les utilise
comme accents (voir `src/app/globals.css`).

Pour remplacer le logo par une version vectorielle officielle (`logo.svg`) :

```bash
# déposer logo.svg ici, puis
pnpm brand:icons   # régénère les icônes iPhone / PWA / onglet
pnpm build         # le logo est détecté automatiquement (svg > webp > png)
```
