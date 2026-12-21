# Calendrier Apple (iCloud) et agendas externes

> **État de vérification**
>
> Les échanges ont été testés de bout en bout contre un serveur CalDAV local (Radicale) :
> - connexion et découverte des calendriers ;
> - écriture des rendez-vous ;
> - lecture des périodes occupées ;
> - lien d'abonnement ICS.
>
> **La connexion n'a pas été testée avec un vrai compte iCloud**, car aucun compte autorisé n'était disponible pendant le développement. iCloud suit la même norme CalDAV, mais il faut faire la vérification décrite en fin de document avec le compte du barbier avant de considérer la connexion Apple comme fonctionnelle.

La page **Admin → Calendriers connectés** propose trois mécanismes indépendants.

## 1. Connexion iCloud (CalDAV), dans les deux sens

### Ce qu'il faut

- L'identifiant Apple du barbier (son adresse e-mail Apple).
- Un **mot de passe spécifique à l'app**.

**Le mot de passe principal du compte Apple n'est jamais demandé et ne doit jamais être saisi.**

Créer le mot de passe spécifique à l'app :

1. Aller sur [account.apple.com](https://account.apple.com) et se connecter. La double authentification doit être activée.
2. Ouvrir **Connexion et sécurité → Mots de passe spécifiques aux apps**, puis générer un mot de passe nommé par exemple « MWN BARBER ».
3. Copier ce mot de passe (format `xxxx-xxxx-xxxx-xxxx`). Il peut être révoqué à tout moment depuis la même page, ce qui coupe immédiatement l'accès.

### Connexion

1. **Calendriers connectés → Connecter iCloud**. Saisir l'identifiant Apple et le mot de passe spécifique, puis **Tester et connecter**.
   - Le serveur `https://caldav.icloud.com` est utilisé par défaut. Un autre serveur CalDAV peut être indiqué, en `https://` uniquement.
   - Pour iCloud, seul un mot de passe au format `xxxx-xxxx-xxxx-xxxx` est accepté. Tout autre format, comme celui d'un mot de passe principal, est refusé avant même d'être envoyé à Apple.
   - La connexion n'est enregistrée qu'après une réponse réussie du serveur, qui liste alors les calendriers.
2. **Choisir les calendriers** :
   - **« Ajouter les rendez-vous à mon agenda »** : le calendrier où MWN BARBER écrit les rendez-vous. Le mieux est d'en créer un dédié dans Calendrier, par exemple « MWN BARBER ».
   - **« Bloquer mes créneaux occupés »** : les calendriers personnels dont les événements rendent les créneaux indisponibles à la réservation.
3. **Enregistrer et synchroniser** : une synchronisation réelle est lancée et son résultat s'affiche. Exemple : « Synchronisé : 3 rendez-vous mis à jour, 5 périodes occupées importées ».

### Sens MWN BARBER → Apple

- Les rendez-vous **confirmés** et **terminés** sont écrits dans le calendrier choisi.
- Un déplacement ou une modification met l'événement à jour. Une annulation, un refus ou une expiration le supprime.
- Contenu de l'événement :
  - titre « Coupe homme · Prénom Nom » ;
  - lieu ;
  - téléphone, prix et référence ;
  - lien vers la fiche dans l'admin.

  Ces informations vont uniquement dans l'agenda privé du barbier.

### Sens Apple → MWN BARBER

- Pour chaque événement des calendriers « occupés », **seules les heures de début et de fin sont importées** : ni titre, ni lieu, ni description, ni participants. La table `external_busy` n'a aucune colonne pour les stocker.
- La fenêtre importée va d'hier jusqu'à la limite de réservation à l'avance (60 jours par défaut), plus 2 jours.
- Les événements récurrents, les exceptions, les journées entières et les fuseaux horaires sont pris en compte. Sont ignorés :
  - les événements « disponibles » (transparents) ;
  - les événements annulés ;
  - ceux créés par MWN BARBER lui-même.
- Ces périodes ne sont **jamais exposées publiquement**. La page de réservation reçoit seulement la liste des créneaux libres, sans savoir pourquoi un créneau manque.
- Un rendez-vous de MWN BARBER déplacé à la main dans Calendrier **ne déplace pas la réservation**. Les réservations se modifient dans l'admin, qui reste la référence et prévient le client. L'événement modifié à la main n'est pas relu : il reprend l'horaire de la réservation la prochaine fois que celle-ci est modifiée.

### Fréquence

- Aussitôt après chaque action dans l'admin : acceptation, confirmation, déplacement, annulation…
- À chaque passage de la tâche planifiée : toutes les 15 minutes, voir [DEPLOIEMENT.md](DEPLOIEMENT.md#3-tâche-planifiée).
- À la demande, avec le bouton **Synchroniser maintenant**.

Conséquence : un nouvel événement personnel ajouté dans Calendrier bloque les créneaux au plus tard au passage suivant de la tâche planifiée.

### Sécurité

- Le mot de passe spécifique est **chiffré (AES-256-GCM, clé `APP_ENCRYPTION_KEY`) avant d'être enregistré**.
- Il n'est jamais réaffiché ni lisible depuis le navigateur, même par la session administrateur (droits par colonne, vérifiés par les tests).
- Il n'apparaît pas dans le journal d'audit.
- Une erreur de synchronisation n'est jamais silencieuse : la connexion passe en état « erreur » avec le message, et une notification est créée au passage en erreur.
- **Déconnecter** supprime la connexion et les périodes importées. Une option permet de retirer aussi de l'agenda les rendez-vous ajoutés par MWN BARBER.

## 2. Import d'un calendrier par lien ICS (lecture seule)

Pour un agenda accessible seulement par un lien `webcal://` ou `https://`, par exemple un calendrier iCloud partagé publiquement ou un agenda d'un autre service :

- **Calendriers connectés → Ajouter un lien ICS**, puis **Tester et ajouter** ;
- les événements bloquent les créneaux, avec les mêmes règles que ci-dessus (heures seulement) ;
- le lien est chiffré comme un mot de passe, car il donne accès à l'agenda.

## 3. Lien d'abonnement (MWN BARBER → n'importe quel agenda)

**Créer le lien** produit une adresse privée de la forme `https://<site>/api/calendar/feed/<jeton>.ics`, à ajouter dans Calendrier sur iPhone : **Réglages → Apps → Calendrier → Comptes → Ajouter un compte → Autre → Ajouter un calendrier avec abonnement**.

- Contenu : les rendez-vous confirmés et terminés, sur les 60 derniers jours et à venir. L'option « Inclure les demandes acceptées, en attente du client » ajoute aussi les demandes acceptées pas encore confirmées.
- Le lien est en lecture seule. Apple le rafraîchit selon son propre rythme, ce qui est moins immédiat que CalDAV.
- Le jeton fait 64 caractères. **Seule son empreinte est stockée en clair** ; le lien lui-même n'est conservé que chiffré, pour pouvoir le réafficher.
- **Nouveau lien** invalide l'ancien immédiatement, et **Désactiver** le coupe. Un jeton inconnu renvoie 404.
- Ce lien contient les noms et téléphones des clients : ne le partager avec personne.

## Vérification à faire avec le vrai compte Apple

1. Générer un mot de passe spécifique à l'app, puis connecter iCloud. La liste des calendriers iCloud doit s'afficher.
2. Créer un calendrier « MWN BARBER » dans Calendrier, le choisir pour les rendez-vous, et cocher un calendrier personnel pour les créneaux occupés.
3. Confirmer un rendez-vous de test : il doit apparaître sur l'iPhone dans le calendrier « MWN BARBER ».
4. Créer un événement personnel sur un créneau libre, puis cliquer **Synchroniser maintenant**. Le créneau ne doit plus être proposé sur `/reserver`, et l'admin ne doit montrer qu'une période « occupée », sans titre.
5. Annuler le rendez-vous de test : l'événement doit disparaître de l'iPhone.

Tant que ces cinq points n'ont pas été constatés, la connexion Apple doit être considérée comme **non vérifiée**.
