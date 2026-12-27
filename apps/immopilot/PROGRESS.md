# Avancement

État au 27 décembre 2026. Le site et l’application sont en ligne sur https://immopilot25.vercel.app, avec une base Supabase dédiée à Paris. **Les inscriptions sont fermées** jusqu’à la fin de la mise en service : [docs/MISE_EN_SERVICE.md](docs/MISE_EN_SERVICE.md). Les comptes ouverts avant gardent un accès complet et gratuit.

## Fonctionne et testé

Chaque ligne est couverte par un parcours automatique dans un navigateur ou par un test sur la base.

**Site public**
- Un seul titre principal par page, titres et descriptions uniques, plan du site, liens internes, aucun débordement de 320 à 1 440 pixels.
- Mesure exacte de l’audience, sans cookie, refus de suivi respecté.

**Inscription et abonnement**, avec le faux Stripe de la machine
- Choix de la formule conservé de l’accueil jusqu’au paiement, montant et date affichés avant la carte, essai de 30 jours.
- Carte refusée puis nouvel essai sur place, inscription laissée en plan puis reprise, deux onglets ouverts en même temps, seconde inscription sans second essai.
- Rappels une semaine puis trois jours avant, premier paiement, factures, renouvellement annuel.
- Résiliation pendant l’essai et après un refus, annulation de la résiliation, reprise, changement de formule dans les deux sens.
- Paiement refusé puis réglé, lecture seule après la fin, suppression de l’espace, droits des collaborateurs.
- Messages de Stripe perdus, rejoués, périmés, falsifiés ou arrivés en retard. Tentative de s’ouvrir l’accès sans payer, refusée par la base.
- Inscriptions fermées tant qu’un réglage manque.

**Application**
- Clients, critères, rapprochement avec les biens, doublons, recherche sans accents, exports.
- Biens, photos, fiche imprimable. Mandats, honoraires calculés, inscription numérotée et définitive. Estimations.
- Agenda, conflits signalés, déplacement à la souris, rappels. Visites, mode terrain, compte rendu sans réseau.
- Ventes par étape, tâches, documents, annonces, alertes, statistiques, réglages, équipe, cinq rôles.
- Étanchéité : une autre agence n’obtient ni fiche, ni export, ni fichier, même avec l’identifiant exact.

Total : 20 tests de calcul, 22 sur la base, 62 parcours. Accessibilité contrôlée sur 12 pages, en deux tailles, sans erreur relevée par l’outil (axe).

## Construit, mais pas éprouvé en conditions réelles

- **Le vrai Stripe.** Aucune clé de test n’était disponible : l’abonnement a été éprouvé avec un faux Stripe écrit d’après sa documentation. Le formulaire de carte, la page de gestion, les factures et la confirmation demandée par la banque restent à vérifier avec de vraies clés de test. Le tableau de l’étape 4 du guide sert à cela. **Ne pas passer en réel avant.**
- **L’envoi des emails** par un vrai service : vérifié seulement dans une boîte locale.
- **Le passage quotidien** : vérifié en l’appelant, pas encore vu tourner chaque matin en ligne.
- **Téléphones** : écrans vérifiés dans un navigateur simulé, pas sur un iPhone ni un Android.
- **Autres navigateurs** : seul Chromium a été testé.
- **Volume** : essayé avec quelques dizaines de fiches, pas avec des milliers.

## N’existe pas

Rien de cette liste n’est promis sur le site, et la FAQ le dit.

- Import d’un fichier de contacts.
- Réception ou envoi d’emails depuis l’application : le bouton Email ouvre votre messagerie, puis l’échange se note.
- Synchronisation avec Google Agenda ou Outlook.
- Publication vers les portails ou les réseaux sociaux : les textes se copient.
- Signature électronique.
- Gestion d’équipes au sein d’une agence : table prête, pas d’écran.
- Notifications sur un téléphone fermé.
- Consultation des fiches hors connexion, par choix : aucune donnée client ne reste sur l’appareil.

## À faire valider

- **Par un juriste** : conditions générales, confidentialité, clause de responsabilité, délais affichés sur les mandats. Le registre des mandats suit les principes attendus (numérotation continue, inscription définitive), mais il n’a pas été audité : gardez votre registre officiel tant que votre conseil n’a pas confirmé qu’il peut le remplacer.
- **Par un comptable** : TVA, mentions des factures, facturation électronique.
- **À l’INPI** : le nom PILOT IMMO.
