# Scénarios de bout en bout

`node e2e/run.mjs` démarre le serveur de production (`next start`, après `pnpm build`) et rejoue les 12 scénarios de
réussite avec Playwright (Chromium) contre le projet Supabase de `.env.local` :

| # | Scénario |
|---|---|
| 1 | Connexion → arrivée directe sur `/dashboard` |
| 2 | Recherche « Restaurants » dans une ville française (commune ; repli sur le code postal si l'API Géo est injoignable) |
| 3 | Résultats issus de sources réelles (compteurs par source) |
| 4 | Ouverture d'une fiche entreprise (sources affichées) |
| 5 | Ajout à une liste |
| 6 | Changement de statut commercial |
| 7 | Journalisation d'un appel avec note |
| 8 | Génération et enregistrement d'un message (aucun envoi) |
| 9 | Planification d'une relance |
| 10 | Déconnexion / reconnexion : statut, interaction, relance et liste retrouvés |
| 11 | Accès refusé sans session (redirection + API 401) et pour un compte hors liste autorisée (API 403) |
| 12 | Source en échec (serveur lancé avec une URL Overpass invalide) : recherche « Partielle », erreur affichée, résultats SIRENE conservés |

## Exécution

```bash
pnpm build
E2E_EMAIL=… E2E_PASSWORD=… \
E2E_DENIED_EMAIL=… E2E_DENIED_PASSWORD=… \
node e2e/run.mjs
```

- `E2E_EMAIL` doit figurer dans `private.allowed_emails` ; `E2E_DENIED_*` (facultatif) doit être un compte confirmé **absent** de cette liste.
- `E2E_CITY` (défaut Montbrison), `E2E_POSTCODE` (défaut 42600), `E2E_ONLY="1,12"` pour ne rejouer que certains scénarios.
- `E2E_COMPANY_ID` : fiche à utiliser si aucune recherche ne renvoie de résultat (environnement sans accès aux sources).
- Captures et rapport : `e2e/artifacts/` (ignoré par git).

Les scénarios écrivent de vraies données (entreprises, listes, interactions…). Utilisez des comptes de test et nettoyez
ensuite, ou un projet Supabase dédié.

## Dernière exécution (20 décembre 2026)

**12/12 réussis** contre le projet Supabase `web-leads`, avec des comptes de test temporaires supprimés ensuite (base
remise à zéro). Contraintes de l'environnement d'exécution, sans effet sur la production :

- l'API Géo (`geo.api.gouv.fr`) et Overpass (`overpass-api.de`) étaient injoignables depuis le proxy de sortie : la
  recherche du scénario 2 s'est faite par **code postal 42600** (37 restaurants réels via SIRENE) et a été correctement
  marquée **Partielle** (« OpenStreetMap n'a pas été interrogé ») ;
- le scénario 12 a été joué sur le Territoire de Belfort (87 boulangeries SIRENE conservées, OpenStreetMap en erreur
  affichée, statut Partielle) ;
- l'API SIRENE et les tuiles OpenStreetMap répondaient (le géocodeur IGN aussi, mais aucun scénario ne l'utilise) ; aucune clé d'IA n'était configurée (messages
  générés par modèles, comme prévu).
