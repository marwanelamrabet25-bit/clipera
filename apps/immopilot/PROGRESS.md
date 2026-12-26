# Avancement

État au 26 décembre 2026. L'application est installée sur https://immopilot25.vercel.app, avec une base Supabase dédiée à Paris. Avant d'ouvrir les inscriptions, il reste à régler l'adresse du site et l'envoi d'emails dans Supabase, puis à saisir les clés de l'assistant et de la dictée : voir [ENVIRONMENT.md](ENVIRONMENT.md#mettre-en-ligne).

## Fonctionne et testé

Chaque ligne est couverte par un parcours automatique dans un navigateur ou par un test sur la vraie base.

- **Comptes** : inscription immédiate sans vérification par email (choix du produit), mot de passe oublié, changement de mot de passe, invitation, rôles, suppression du compte.
- **Clients** : création, doublons signalés, critères, rapprochement avec les biens, recherche sans accents, export.
- **Biens** : création, photos (ajout, photo principale, suppression), fiche imprimable.
- **Mandats** : brouillon, honoraires calculés, inscription numérotée et définitive.
- **Estimations** : références saisies, calcul au m², validation par un professionnel, avis imprimable, passage au mandat.
- **Agenda** : conflits signalés, déplacement à la souris, rappels.
- **Visites** : mode terrain, compte rendu sans réseau puis envoi automatique, dictée.
- **Transactions** : pipeline à la souris et au menu, confirmation avant clôture, statistiques à jour.
- **Tâches, documents, marketing, notifications, recherche globale, réglages, exports**.
- **Étanchéité** : une autre agence n'obtient ni fiche, ni export, ni fichier, même avec l'identifiant exact.

Total : 9 tests unitaires, 15 sur la base, 53 de parcours, dont 6 avec l’offre gratuite de Vercel.

## Construit, mais pas éprouvé en conditions réelles

- **Assistant** : vérifié avec un faux serveur de modèle (six scénarios, refus, pannes, double validation). Aucune clé Anthropic n'était disponible : la qualité des réponses du vrai modèle n'a pas été mesurée. Même limite pour Mistral par Vercel AI Gateway : nos demandes suivent sa documentation, mais le vrai service n'a pas encore répondu : l'offre attend un moyen de paiement. Essai prêt : `tests/ai/essai-reel.mjs`, 13 demandes sur des données fictives.
- **Dictée** : la chaîne complète marche avec le vrai service, mais seulement sur une voix de synthèse médiocre, avec des erreurs sur les noms propres. À essayer avec de vraies voix, en extérieur.
- **Téléphones** : écrans vérifiés dans un navigateur simulé, pas sur un iPhone ni un Android. L'installation et le micro sur iPhone sont à contrôler.
- **Autres navigateurs** : seul Chromium a été testé.
- **Volume** : essayé avec quelques dizaines de fiches, pas avec des milliers.

## N'existe pas

- Réception ou envoi d'emails depuis l'application : le bouton Email ouvre votre messagerie, puis l'échange se consigne.
- Synchronisation avec Google Agenda ou Outlook.
- Publication vers les portails ou les réseaux sociaux : les textes se copient.
- Import de fichiers clients existants.
- Signature électronique.
- Gestion d'équipes au sein d'une agence : table prête, pas d'écran.
- Notifications sur un téléphone fermé.
- Consultation des fiches hors connexion, par choix : aucune donnée client ne reste sur l'appareil.

## À valider par un juriste

Le registre des mandats suit les principes attendus (numérotation continue, inscription définitive), mais il n'a pas été audité. Gardez votre registre officiel tant que votre conseil n'a pas confirmé qu'il peut le remplacer. Même prudence pour les mentions des annonces et les délais affichés sur les mandats.
