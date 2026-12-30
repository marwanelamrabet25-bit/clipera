# IPHONE DEAL INTELLIGENCE — Phase 1 : audit et faisabilité

Audit réalisé le 30 décembre 2026. Aucun code n'a été écrit. Ce document n'est pas un avis juridique.

## 1. Conclusion

**Le logiciel est réalisable, sauf sur un point : aucune méthode autorisée ne permet aujourd'hui de surveiller Leboncoin automatiquement.**

| Élément | Verdict |
|---|---|
| Catalogue, statistiques, estimation, marge, risques, score, alertes, application, hébergement | Réalisable |
| Analyse d'une annonce Leboncoin que tu transmets toi-même | Réalisable dès la phase 4 |
| Surveillance automatique de Leboncoin | **Bloquée** : il faut un accord écrit de Leboncoin |
| Prix de vente réellement conclus | **Aucune source ouverte** : seules tes propres ventes en fourniront |
| Prix eBay pour estimer la valeur | **Bloqué** : la licence de l'API l'interdit sans accord écrit |

Trois constats changent le projet :

1. **L'activité doit être portée par un adulte.** Leboncoin et Telegram sont interdits aux moins de 18 ans, et un mineur non émancipé ne peut pas être commerçant (§ 4).
2. **La formule de marge du cahier des charges oublie les cotisations.** Dans ton exemple, le prix d'achat maximum n'est pas de 150 €, mais d'environ 125 € (§ 5).
3. **Le facteur limitant sera le nombre d'observations, pas le code.** Il faut commencer par quelques références, pas par toutes (§ 6).

### Niveaux de preuve

- **A** : page officielle lue directement pendant l'audit.
- **B** : extrait de page officielle obtenu par un moteur de recherche. La page complète n'a pas été lue.
- **C** : source secondaire ou connaissance générale, à confirmer.

Les CGU de Leboncoin et la licence eBay sont au niveau B, car ces pages n'ont pas pu être ouvertes depuis l'environnement de travail. **Un adulte doit les relire en entier avant toute décision qui en dépend.**

## 2. Leboncoin, source prioritaire

### 2.1. Ce que disent les règles

| Fait | Preuve |
|---|---|
| Le fichier `robots.txt` interdit l'accès par robot ou méthode automatique sans permission spéciale | A |
| Il ferme aussi `/recherche`, `/api/` et `/ad/` aux assistants IA. Des exceptions existent pour l'automobile et l'immobilier, pas pour les téléphones | A |
| CGU, art. 10.2 : interdiction d'utiliser un robot, d'extraire des annonces « à des fins commerciales ou non » et d'interroger le site pour le compte d'un tiers | B |
| CGU, art. 10.1 : Leboncoin se déclare producteur de ses bases de données (art. L342-1 et L342-2 du Code de la propriété intellectuelle) | B |
| La cour d'appel de Paris a condamné un site qui reprenait ses annonces, le 2 février 2021 | C |
| Loi, art. L342-3 : on ne peut pas interdire à un utilisateur légitime d'extraire une partie **non substantielle** de la base ; une clause contraire est nulle | B |
| Loi, art. L342-2 : l'extraction **répétée et systématique** peut être interdite si elle dépasse l'usage normal | C |

### 2.2. Les accès possibles

| Voie | Fonctionnement | Verdict |
|---|---|---|
| **1. Saisie assistée** | Tu reçois l'alerte officielle, tu ouvres l'annonce et tu colles son texte dans l'application | **Retenue.** Un humain consulte et le volume reste modéré |
| **2. Lecture automatique des e-mails d'alerte** | Une boîte dédiée reçoit les alertes et le logiciel les lit | **En attente d'accord écrit.** Techniquement simple et sans contournement, mais c'est une extraction systématique à but commercial |
| **3. Serveur MCP officiel** | Leboncoin l'a ouvert en février 2026 pour ChatGPT, puis Dots et Muse. Chaque agent est examiné, avec des quotas (C) | **À demander.** Accord peu probable pour un projet personnel, mais la demande est gratuite |
| **4. Assistants officiels** | Muse, l'assistant gratuit de Meta, consulte les annonces Leboncoin (A). Réservé aux 18 ans et plus | Complément manuel, sans lien avec notre base |
| **5. Scraping, API non officielle, serveurs MCP de tiers** | Récupération sans autorisation | **Exclue** |

Les alertes officielles sont utiles telles quelles : **jusqu'à 50 recherches sauvegardées**, avec notification dans l'application et par e-mail (A). La fréquence des e-mails et leur contenu exact ne sont pas documentés. Il faudra les observer sur de vraies alertes.

### 2.3. Conséquence

Au démarrage, Leboncoin détecte les nouvelles annonces avec ses alertes, et notre logiciel les analyse. Tu gardes un geste manuel par annonce. La voie 2 sera conçue pour se brancher sans rien reconstruire, mais restera **désactivée et affichée « non disponible »** tant que l'accord n'est pas obtenu.

La demande à envoyer est prête : [03-demande-leboncoin.md](03-demande-leboncoin.md).

## 3. Autres sources

| Source | Ce qu'elle offre | Obstacle | Décision |
|---|---|---|---|
| **Tes achats et ventes** | Les seuls vrais prix de transaction | Volume faible au début | **Retenue, prioritaire** |
| **Saisie manuelle d'annonces** | Prix affichés réels | Temps humain | **Retenue** |
| **Prix de reprise et prix reconditionnés**, relevés à la main | Un plancher et un plafond | Ce ne sont pas des prix entre particuliers | **Retenue** comme repère, hors des statistiques |
| **eBay, API Browse** | Annonces en cours, 5 000 appels par jour (B) | Production réservée aux partenaires, sans garantie d'accès (A). Interdiction de modéliser des prix (B) | **Écartée** sauf accord écrit |
| **eBay, Marketplace Insights** | Ventes des 90 derniers jours | Accès limité aux développeurs approuvés (B) | **Écartée** |
| **eBay, étude de produits** | Ventes conclues, gratuit pour les vendeurs (C) | Consultation manuelle. Couverture française et durée à confirmer | Contrôle visuel seulement |
| **Vinted** | Annonces de particuliers | L'API sert à gérer son propre stock. Robots interdits (C) | **Écartée** |
| **Back Market et autres reconditionneurs** | Prix de professionnels | Affiliation possible (C), mais destinée à la promotion. Flux de prix non confirmé | **Écartée** en automatique |
| **Rakuten France** | Annonces d'occasion | Accès actuel à l'API non confirmé (C) | À vérifier plus tard |
| **Keepa** | Historique des prix Amazon | À partir de 49 € par mois (C), sans prix entre particuliers | **Écartée** : trop cher pour l'usage |
| **Sites d'estimation** (FlipRadar, Okazza…) | Médianes Leboncoin | Origine des données et méthode invérifiables | **Écartée** |
| **Facebook Marketplace** | Annonces de particuliers | Non étudié en détail | **Écartée** par défaut |

**Prix affiché et prix de vente.** Presque toutes nos données seront des prix demandés. Les annonces trop chères restent en ligne plus longtemps, ce qui tire les prix observés vers le haut. Le logiciel affichera donc « prix affiché médian », jamais « prix de vente », tant que tes ventes ne permettent pas de mesurer l'écart.

## 4. Cadre légal

Ton cahier des charges prévoit qu'un parent « encadre » les transactions. **Si tu es mineur, cela ne suffit pas : l'adulte doit être le titulaire réel des comptes et de l'activité.**

| Règle | Preuve |
|---|---|
| Leboncoin : « L'utilisation de notre plateforme est interdite pour les mineurs » | A |
| Telegram : 18 ans minimum dans l'Union européenne | A |
| Un mineur non émancipé ne peut être ni commerçant ni micro-entrepreneur. Émancipé, il lui faut une autorisation du juge pour faire du commerce | A |
| Pour Leboncoin, acheter pour revendre est une activité professionnelle : Compte Pro, immatriculation et déclaration des revenus | B |
| Un revendeur habituel d'objets d'occasion doit se déclarer en préfecture et tenir un registre. Sanction : jusqu'à 6 mois de prison et 30 000 € d'amende | B |
| Un vendeur professionnel doit la garantie légale de conformité : 2 ans, dont 12 mois où le défaut est présumé d'origine sur l'occasion | C |
| Il doit aussi 14 jours de rétractation pour une vente à distance, y compris sur l'occasion | B |

**À faire par l'adulte avant la première revente :** confirmer ces points auprès de la chambre de commerce, d'un comptable ou de la préfecture.

**Effets sur le logiciel :**

- Il produira un registre des achats et des ventes (IMEI, date, vendeur, prix). Sa validité comme registre officiel reste à confirmer en préfecture.
- Les données personnelles des vendeurs ne seront pas enregistrées lors de l'analyse d'une annonce. Elles n'apparaîtront que dans le registre, si l'achat a lieu.
- Les alertes passeront par défaut par l'application et par e-mail. Telegram sera un canal en option, sur le compte d'un adulte.

## 5. Rentabilité : la formule à corriger

En micro-entreprise, les cotisations se calculent sur le **prix de vente total**, pas sur le bénéfice. Taux 2026 pour l'achat-revente : 12,3 %, plus 0,1 % de formation (B).

Ton exemple, avec une revente prudente à 200 €, 10 € de frais et 40 € de bénéfice voulu :

| Situation | Prix d'achat maximum | Bénéfice réel si tu achètes à 150 € |
|---|---|---|
| Formule du cahier des charges | 150,00 € | 40,00 € |
| Avec cotisations (12,4 %) | **125,20 €** | **15,20 €** |
| Avec cotisations et commission Leboncoin de 9 % | **107,20 €** | **− 2,80 €** |

La commission de 9 % sur les téléphones concerne les professionnels sans abonnement qui vendent par Transaction sécurisée (A). Restent à ajouter l'impôt sur le revenu, les éventuels frais d'insertion et une réserve pour les retours et la garantie.

À l'achat, une Transaction sécurisée avec livraison coûte 0,70 € + 5 %, soit 8,20 € pour un téléphone à 150 €. En remise en main propre, les frais sont plafonnés à 1,99 € (A).

**Décision :** le calculateur intégrera ces charges par défaut, avec des taux modifiables. Sans elles, il recommanderait des achats perdants.

## 6. Combien de données faut-il ?

Des générations 11 à 16, le catalogue compte 24 modèles et 78 références modèle + capacité (C, à valider sur les fiches Apple en phase 3). Avec 6 états et 5 niveaux de batterie, on obtient **2 340 combinaisons**. Les remplir toutes est irréaliste.

Marge d'erreur du prix médian pour un téléphone à 220 €, simulée avec une dispersion des prix de 15 % :

| Observations comparables | Marge d'erreur (95 %) | Affichage prévu |
|---|---|---|
| 5 | ± 34 € | Données insuffisantes |
| 8 | ± 26 € | Fragile |
| 20 | ± 17 € | Correct |
| 30 | ± 15 € | Solide |
| 50 | ± 11 € | Solide |

La dispersion de 15 % est une hypothèse. Les seuils seront recalculés avec les prix réels.

**Décisions :**

- **Commencer par 6 références**, à choisir selon ton budget. Proposition : iPhone 12 64 Go, 12 128 Go, 13 128 Go, 13 Pro 128 Go, 14 128 Go et 15 128 Go.
- **Viser 30 annonces par référence**, soit 180 saisies.
- **Estimer d'abord par modèle et capacité.** L'effet de l'état et de la batterie ne sera appliqué que lorsque les données permettront de le mesurer.

**Catalogue :** la gamme a évolué. Il faut prévoir les variantes « e », « Air » et « Duo » (pliable), et des capacités jusqu'à 2 To (C). Le cahier des charges s'arrêtait à 1 To.

## 7. Coûts mensuels estimés

| Poste | Estimation |
|---|---|
| Serveur Hetzner CX23, adresse IP et sauvegardes : 7,09 € HT (C) | ≈ 8,50 € TTC |
| Lecture des annonces ambiguës par IA (Claude Haiku 5.5) : 0,40 $ pour 1 000 annonces | < 1 € |
| Nom de domaine | ≈ 1 € |
| Alertes e-mail, application, Telegram | 0 € |
| **Total** | **≈ 10 à 11 € par mois** |

Aucune dépense n'est nécessaire avant le déploiement (phase 12). Le coût de l'IA suppose 1 500 jetons lus et 500 écrits par annonce, à mesurer en phase 4.

## 8. Risques

| Risque | Gravité | Réponse |
|---|---|---|
| Leboncoin refuse ou ne répond pas | Élevée | La saisie assistée reste le mode normal. Le refus est affiché, pas contourné |
| Trop peu d'observations | Élevée | 6 références au départ, niveau de confiance visible, pas de score sans données suffisantes |
| Prix affichés supérieurs aux prix réels | Élevée | Estimation prudente, puis correction avec tes ventes réelles |
| Téléphone volé, bloqué ou défectueux | Élevée | Liste de contrôle obligatoire. Aucun service officiel et gratuit de vérification d'IMEI volé n'a été trouvé pour la France |
| Activité menée par un mineur ou non déclarée | Élevée | Un adulte titulaire, avant la première revente |
| Changement des CGU ou des taux | Moyenne | Taux modifiables, relecture des règles tous les six mois |
| Perte de données | Moyenne | Sauvegarde quotidienne hors du serveur, restauration testée |

## 9. Tes critères de réussite

| Critères (partie 23) | Situation |
|---|---|
| 1, 3, 4 à 11, 14 à 16 | Atteignables avec l'architecture proposée |
| 2. Collecte de données réelles autorisée | Atteignable **par saisie assistée**. Automatique : dépend de Leboncoin |
| 12. Notifications | Atteignable. Telegram seulement avec un compte adulte |
| 13. Fonctionnement en arrière-plan | Analyses, statistiques et sauvegardes : oui. Réception de nouvelles annonces : dépend de Leboncoin |

## 10. Sources principales

**Lues directement (A)**

- [robots.txt de Leboncoin](https://www.leboncoin.fr/robots.txt)
- [Leboncoin : sauvegarder une recherche](https://assistance.leboncoin.info/hc/fr/articles/360000592385)
- [Leboncoin : conseils aux familles (interdiction aux mineurs)](https://assistance.leboncoin.info/hc/fr/articles/8886310077458)
- [Leboncoin : commission](https://assistance.leboncoin.info/hc/fr/articles/6677544788370) et [frais acheteur](https://assistance.leboncoin.info/hc/fr/articles/360000036020)
- [Leboncoin : partenariat avec Muse](https://presse.leboncoincorporate.com/actualites/leboncoin-se-connecte-a-muse-le-nouvel-agent-ia-personnel-de-meta-bd5f3-763e3.html)
- [Telegram : conditions pour l'UE](https://telegram.org/tos/eu)
- [Service Public : créer une entreprise en étant mineur](https://entreprendre.service-public.gouv.fr/vosdroits/F31627)
- [eBay : conditions d'accès aux Buy APIs](https://developer.ebay.com/api-docs/buy/static/buy-requirements.html)

**Extraits seulement (B), à relire en entier**

- [CGU de Leboncoin](https://www.leboncoin.fr/dc/cgu)
- [Licence de l'API eBay](https://developer.ebay.com/join/api-license-agreement) et [limites d'appels](https://developer.ebay.com/develop/get-started/api-call-limits)
- [Article L342-3 du Code de la propriété intellectuelle](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044365654)
- [Cotisations des micro-entreprises](https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprises-quel-est-le-montant-de-vos-cotisations-sociales)
- [Déclaration des revendeurs d'objets mobiliers](https://www.entreprises.gouv.fr/la-dge/publications/demarrer-la-vente-de-biens-doccasion-tout-savoir-sur-la-declaration-pour)
- [Droit de rétractation](https://www.service-public.gouv.fr/particuliers/vosdroits/F10485)

**Secondaires (C)**

- [Accès au serveur MCP de Leboncoin (NXUS, d'après le Journal du Net)](https://nxus.fr/blog/leboncoin-le-serveur-mcp-ouvre-les-annonces-aux-agents-ia)
- [Arrêt du 2 février 2021 (CMS)](https://cms.law/en/fra/news-information/arret-leboncoin-web-scraping-droit-sui-generis-sur-les-bases-de-donnees)
- [Garantie légale de conformité (Que Choisir)](https://www.quechoisir.org/decryptage-garantie-legale-de-conformite-vos-questions-nos-reponses-n2423)
- [Prix Hetzner](https://www.cloudsoftzone.com/tools/hetzner-cloud) et [Keepa](https://apiwren.com/guides/keepa-api-pricing)
- [API Vinted](https://www.lobstr.io/blog/vinted-api)
