# Sources de données — WEB LEADS INTELLIGENCE

Chaque donnée affichée porte sa **source**, sa **date de collecte**, son **statut de vérification** et un **indice de confiance**.
Une information introuvable est affichée « Non trouvé » : l'outil n'invente jamais une valeur.
Les résultats d'une recherche **ne sont jamais présentés comme exhaustifs** : une recherche interrompue, plafonnée
ou dont une source a échoué est affichée « Partielle » avec la cause.

> **État de vérification (20 décembre 2026, depuis la production Vercel, région Paris).** Fonctionnent en réel :
> **SIRENE**, **OpenStreetMap via Overpass** (instance `ovp.dresel.systems`, données du jour), **API Géo**,
> **géocodeur IGN** et **tuiles OpenStreetMap**. Recherche « Tous les commerces & artisans locaux » dans un rayon de
> 10 km autour de Pierrefontaine-les-Varans (Doubs) : **terminée**, 401 commerces et artisans (117 via OpenStreetMap,
> 299 via SIRENE, doublons fusionnés), **36 avec téléphone**, aucune école, mairie, association ni SCI. Le même jour,
> `overpass.private.coffee` renvoyait par intermittence une page d'erreur (« OSM3S Response ») et `maps.vk.com` a
> répondu (données du jour) puis renvoyé une fois une erreur 504 : la bascule entre instances couvre ces pannes.
> Une première version de la requête (filtre `around` répété par sélecteur) dépassait le délai : elle passe désormais
> par un rectangle englobant (≈ 9 s sur ce secteur). Tous les connecteurs sont testés hors ligne (`pnpm test`). Le panneau
> *Paramètres › Intégrations* affiche l'état réel de chaque source (dernier succès, dernière erreur, appels du jour) et
> propose un bouton « Tester ».
>
> **Téléphones : couverture réelle.** SIRENE ne publie aucun téléphone. OpenStreetMap en donne pour une partie des
> commerces cartographiés (39 sur 143 dans le secteur testé) ; l'analyse des sites officiels en ajoute quand un site
> existe. Pour le reste, la fiche propose « Trouver le numéro » : liens de recherche manuelle (Google Maps, PagesJaunes,
> Google) et, si `ANTHROPIC_API_KEY` est configurée, une recherche web par l'IA qui n'enregistre un numéro que s'il figure
> dans l'extrait cité d'une page consultée (« non vérifié », page source conservée). Cette recherche IA est couverte par
> des tests avec réponses simulées ; **elle n'a pas encore été exécutée avec une vraie clé**.

| Source | Rôle | Clé | Conditions principales | Variables |
|---|---|---|---|---|
| **Registre SIRENE** via l'API *Recherche d'entreprises* (`https://recherche-entreprises.api.gouv.fr`) | Source officielle : raison sociale, SIREN/SIRET, NAF, adresse, état administratif, effectifs, date de création, dirigeants publiés | Aucune | Service public (DINUM), données INSEE sous Licence Ouverte 2.0. Limite publiée d'environ **7 requêtes/s par IP** : l'outil espace ses appels et respecte les réponses 429 (`Retry-After`). Les établissements **en diffusion partielle** ou **opposés au démarchage** ne sont pas importés. | — |
| **OpenStreetMap** via l'API *Overpass* — instances publiques essayées dans l'ordre : `https://ovp.dresel.systems/api/interpreter`, `https://maps.vk.com/osm/tools/overpass/api/interpreter`, `https://overpass.private.coffee/api/interpreter` | Commerces cartographiés : coordonnées GPS, **téléphone**, site, horaires, réseaux quand ils sont renseignés (c'est la principale source de téléphones) | Aucune | © contributeurs OpenStreetMap, licence **ODbL** (attribution affichée). Les trois instances sont listées sur le wiki OSM comme ouvertes à tout projet : dresel.systems (gratuite, sans clé, 4 requêtes simultanées max par IP, l'application doit s'identifier — l'outil envoie un User-Agent dédié —, données mises à jour chaque jour), VK Maps (« utilisable dans tout projet », sans limite annoncée), private.coffee (idem ; prévenir l'opérateur avant un usage à grande échelle). L'outil reste sobre : une requête à la fois, 1,5 s minimum entre deux requêtes vers un même serveur, arrêt sur 429/504. Une instance en panne est mise de côté 5 minutes (2 en cas de délai dépassé) et l'étape suivante passe à la suivante. L'instance principale `overpass-api.de` n'est **jamais** utilisée par défaut : son règlement la réserve à la communauté OSM et oriente les usages commerciaux vers une instance auto-hébergée ou payante. | `OVERPASS_URL` |
| **API Géo** (`https://geo.api.gouv.fr`) | Communes, codes postaux, départements, régions, contours | Aucune | Service public, Licence Ouverte. | `GEO_API_URL` |
| **Géocodeur de la Géoplateforme IGN** (`https://data.geopf.fr/geocodage`) | Adresse → coordonnées (recherche par rayon autour d'une adresse) | Aucune | Service public IGN (successeur de l'API Adresse), Licence Ouverte. | `GEOCODER_URL` |
| **Site officiel de l'entreprise** | Vérification HTTPS, titre, description, adaptation mobile, formulaire de contact, coordonnées et réseaux publiés par l'entreprise elle-même | Aucune | `robots.txt` lu et respecté avant toute page (RFC 9309) ; **3 requêtes maximum par site** (robots.txt, accueil, page contact) ; aucune protection contournée ; aucun scan de ports, aucun formulaire soumis. | `LEADS_USER_AGENT` |
| **Fond de carte** (tuiles OpenStreetMap par défaut) | Affichage de la carte (navigateur) | Aucune | Politique d'usage des tuiles OSMF : usage modéré, attribution obligatoire, aucun téléchargement massif. Pour un usage intensif, configurez un fournisseur de tuiles. | `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` |
| **Assistant IA** (Anthropic par défaut) | Analyses, angles d'approche, messages, recherche en langage naturel | **Oui** | Seuls des faits sur l'entreprise sont transmis (pas de numéros ni d'e-mails personnels). Les sorties sont des **suggestions** : les hypothèses sont séparées des faits, rien n'est envoyé automatiquement. | `ANTHROPIC_API_KEY`, `AI_*` |

## Sources volontairement non utilisées

- **Annuaires privés, Google Maps, Pages Jaunes, LinkedIn, Instagram, Facebook** : leurs conditions interdisent l'extraction
  automatisée ou exigent un contrat/une clé payante. Les liens vers ces profils ne sont repris **que** s'ils sont publiés par
  l'entreprise sur son propre site ou dans OpenStreetMap ; aucune page de ces réseaux n'est consultée par l'outil.
- **API SIRENE de l'INSEE** (`api.insee.fr`) : non nécessaire en V1 (l'API Recherche d'entreprises expose les mêmes données
  publiques sans clé). Elle pourra être ajoutée comme connecteur facultatif avec une clé personnelle.

## Données publiques ≠ données librement réutilisables

Les données collectées restent soumises au RGPD dès qu'elles concernent une personne physique (dirigeant, entrepreneur
individuel, e-mail nominatif). L'outil :

- exclut les établissements SIRENE en diffusion partielle et ceux qui ont exprimé une opposition à la prospection ;
- applique une **liste d'opposition** (SIRET, SIREN, téléphone, e-mail, domaine) avant tout import ;
- passe un contact au statut « Ne plus contacter » sur simple demande : ses relances sont annulées et aucune nouvelle relance n'est possible (contrainte en base) ;
- permet l'effacement d'une fiche (avec ajout facultatif à la liste d'opposition) et la purge automatique selon la durée de conservation choisie ;
- ne score jamais sur des caractéristiques personnelles ou sensibles : uniquement des signaux d'activité et de présence numérique.
