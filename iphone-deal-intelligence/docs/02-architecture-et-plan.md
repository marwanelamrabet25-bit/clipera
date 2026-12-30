# IPHONE DEAL INTELLIGENCE — Architecture recommandée et plan de développement

Ce plan découle de l'[audit de faisabilité](01-audit-faisabilite.md). L'architecture détaillée (schéma complet, contrats d'API, maquettes) est l'objet de la phase 2.

## 1. Principe

Un seul serveur, une seule base et un code découpé en modules indépendants. Pour un utilisateur, une architecture en microservices coûterait plus cher et tomberait plus souvent en panne.

```
 Alertes Leboncoin (application officielle)
        │  tu ouvres l'annonce et tu colles son texte
        ▼
┌───────────────────────── Serveur (Docker) ─────────────────────────┐
│                                                                    │
│  Application web ──► API ──► Base PostgreSQL ◄── Worker            │
│  (Next.js)          (Python)  données + file      (Python)         │
│                               de tâches           + planificateur  │
│                                                                    │
│  Connecteurs : saisie assistée [actif]                             │
│                e-mails Leboncoin [désactivé, accord requis]        │
│                mes transactions [actif]                            │
└──────────┬──────────────────────┬──────────────────────┬───────────┘
           ▼                      ▼                      ▼
   Alertes : application,   Sauvegarde chiffrée    Surveillance externe
   e-mail, Telegram         hors du serveur        (prévient si panne)
```

## 2. Choix techniques

| Besoin | Choix | Raison | Alternative écartée |
|---|---|---|---|
| Moteurs et API | Python, FastAPI | Meilleurs outils statistiques, un seul langage pour tous les calculs | Tout en TypeScript : statistiques moins solides |
| Base | PostgreSQL | Historique, contraintes strictes, transactions | SQLite : moins adapté à plusieurs services simultanés |
| File de tâches et planification | Procrastinate, dans PostgreSQL | Reprise après panne sans service supplémentaire | Celery + Redis : un composant de plus à maintenir |
| Interface | Next.js, TypeScript | Interface soignée, installable sur téléphone, notifications sans Telegram | Outil de tableau de bord tout fait : trop générique |
| Hébergement | VPS Hetzner, Docker Compose | ≈ 8,50 € par mois, toujours actif, données maîtrisées | Supabase Pro + Vercel Pro : ≈ 45 $ par mois. Offres gratuites : base mise en pause après 7 jours d'inactivité |
| Lecture des annonces | Règles d'abord, IA si le texte est ambigu | Résultat reproductible et gratuit dans la plupart des cas | Tout par IA : plus difficile à vérifier |

**Indépendance vis-à-vis de l'IA.** L'IA ne fait qu'une chose : transformer un texte d'annonce en champs structurés. Elle ne calcule ni prix, ni marge, ni score. Si elle est coupée, le logiciel continue et demande une confirmation manuelle pour les cas ambigus.

**Séparation avec CLIPERA.** Les deux projets n'ont rien en commun. Il faut un dépôt privé, une base et des clés distincts, pour qu'une erreur sur l'un ne touche pas l'autre.

## 3. Les modules

| Module | Rôle | Règle essentielle |
|---|---|---|
| Catalogue | Références uniques : génération, variante, capacité | Aucune donnée de prix. Nouveau modèle = nouvelle ligne, pas de nouveau code |
| Connecteurs | Font entrer les observations | Tous au même format, activables séparément, avec leur statut d'autorisation |
| Identification | Relie une annonce à une référence | En cas de doute : « à confirmer », jamais de choix au hasard |
| Qualité | Doublons, prix aberrants, champs manquants, fraîcheur | Une exclusion est enregistrée avec son motif, jamais supprimée |
| Marché | Médiane, quartiles, dispersion, tendances sur 7, 30, 90 et 180 jours | Pas de statistique sans nombre d'observations ni niveau de confiance |
| Estimation | Valeurs basse, centrale et haute | Comparables pondérés et listés. Prix affichés et transactions séparés |
| Risques | Points confirmés, déclarés, non vérifiés, manquants | Un risque majeur non levé bloque toute recommandation |
| Rentabilité | Trois scénarios et prix d'achat maximum | Cotisations et commissions incluses par défaut |
| Score | Note sur 100 avec explication | « Données insuffisantes » remplace la note si les comparables manquent |
| Alertes | Application, e-mail, Telegram | Une alerte par annonce, sauf baisse de prix |
| Performance | Compare les estimations à tes ventes réelles | Chaque estimation garde sa version d'algorithme |

### Règles d'estimation au départ

- **Valeur centrale :** médiane pondérée des prix affichés comparables.
- **Valeur basse :** premier quartile pondéré. C'est elle qui sert au scénario prudent.
- **Valeur haute :** troisième quartile pondéré.
- **Pondération :** âge de l'observation, état, batterie, qualité de l'annonce.
- **Moins de 8 comparables :** aucune estimation, aucun score.

Ces règles sont un point de départ. Elles seront ajustées sur des résultats mesurés, jamais à l'intuition.

### Conservation des données

Le texte brut et les données normalisées sont stockés séparément, comme demandé. Avant l'enregistrement, le nom et le téléphone du vendeur sont retirés du texte. La durée de conservation du texte brut sera réglable. Les prix et l'historique normalisés sont conservés sans limite.

## 4. Plan par phases

**Deux adaptations par rapport à ton plan :**

- L'écran de saisie est avancé de la phase 10 à la phase 4, car sans collecte automatique c'est lui qui alimente la base.
- Le calcul de marge avec cotisations est validé avant le score, car le score en dépend.

Chaque phase se termine par une preuve. Sans elle, on ne passe pas à la suivante.

| Phase | Contenu | Preuve exigée pour continuer |
|---|---|---|
| **1. Audit** | Ce document | Tes réponses aux décisions du § 5 |
| **2. Architecture** | Schéma de base complet, contrats d'API, règles de calcul écrites, maquettes des 8 écrans | Schéma créé sur une base vide, puis annulé sans erreur |
| **3. Base et catalogue** | Migrations, 78 références vérifiées sur les fiches Apple, sauvegarde | Restauration d'une sauvegarde réussie. Aucun doublon de référence |
| **4. Collecte et qualité** | Saisie assistée, identification, doublons, contrôle qualité | Au moins 98 % de références exactes sur 100 vraies annonces relues à la main. Aucune confusion entre variantes |
| **5. Marché** | Statistiques, périodes, tendances | Résultats identiques à un calcul indépendant sur les mêmes données |
| **6. Estimation** | Trois valeurs, comparables, confiance | Test sur annonces mises de côté : erreur mesurée et publiée, même si elle est mauvaise |
| **7. Détection** | Écart au marché, anomalies, annonces suspectes | Cas de référence classés correctement, dont des pièges (coque, pièces détachées, compte bloqué) |
| **8. Marge et risques** | Scénarios, prix maximum, liste de contrôle | Exemples calculés à la main au centime près. Un risque majeur bloque toujours |
| **9. Alertes et automatisation** | Canaux d'alerte, tâches planifiées, reprise | Alerte reçue sur ton téléphone. Arrêt brutal du worker sans perte ni doublon |
| **10. Application** | Les 8 écrans, responsive | Parcours complet testé dans un vrai navigateur, sur mobile et ordinateur |
| **11. Tests** | Cas extrêmes, charge, sécurité | Suite complète réussie. Données de test isolées de la production |
| **12. Déploiement** | Serveur, sauvegardes externes, surveillance | 7 jours de fonctionnement continu, ordinateur éteint. Restauration réelle réussie |
| **13. Amélioration** | Comparaison avec les ventes réelles | Erreur moyenne et médiane par modèle dès les premières ventes |

La base se remplit à partir de la phase 4. Plus la saisie commence tôt, plus les phases 5 à 7 auront de vraies données. Sans elles, ces phases seront validées sur des données de test signalées comme telles, et **ne seront pas déclarées opérationnelles**.

## 5. Décisions attendues

| N° | Décision | Recommandation | Bloque |
|---|---|---|---|
| 1 | Quel adulte est titulaire des comptes et de l'activité ? | Un parent, qui relit l'audit et les CGU | La première revente et l'envoi de la demande à Leboncoin |
| 2 | Mode de collecte Leboncoin | Saisie assistée maintenant, demande d'accord en parallèle | Phase 4 |
| 3 | Emplacement du code | Nouveau dépôt privé, séparé de CLIPERA | Phase 3 |
| 4 | Les 6 références de départ et le budget par téléphone | Liste proposée au § 6 de l'audit | Phase 4 |
| 5 | Hébergement à environ 10 € par mois | Accord de principe, dépense seulement en phase 12 | Phase 12 |
