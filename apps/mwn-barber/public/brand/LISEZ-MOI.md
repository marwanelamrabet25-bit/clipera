# Logo officiel MWN BARBER

Déposer ici le fichier original du logo, **sans le modifier** :

- `logo.svg` (idéal), ou `logo.png` / `logo.webp` sur fond transparent.

Ensuite :

```bash
pnpm brand:icons   # régénère les icônes iPhone / PWA à partir du logo
pnpm build         # le logo est détecté automatiquement et remplace le nom composé
```

Le logo est toujours affiché à sa hauteur cible avec une largeur automatique : ses proportions ne
sont jamais modifiées.
