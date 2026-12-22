# E-mails (Resend)

## Configuration

1. Créer un compte sur [resend.com](https://resend.com).
2. **Domains → Add domain** : ajouter le domaine d'envoi, par exemple `exemple.fr` ou un sous-domaine `mail.exemple.fr`.
3. Créer chez l'hébergeur DNS les enregistrements indiqués par Resend (SPF, DKIM et, conseillé, DMARC). Attendre que le domaine passe à **Verified**.
4. **API Keys → Create API key** avec la permission « Sending access », limitée à ce domaine. Mettre la clé dans `RESEND_API_KEY`.
5. `EMAIL_FROM` doit utiliser le domaine vérifié, par exemple `MWN BARBER <rendez-vous@exemple.fr>`.
6. Dans l'administration, ouvrir **Paramètres → E-mails** :
   - les indicateurs montrent ce qui est configuré, sans jamais afficher de secret ;
   - le bouton **« Envoyer un e-mail de test »** envoie un vrai message à l'adresse de notification et affiche la réponse réelle de Resend.

## Modèles

Tous les e-mails sont en français et existent en version HTML et texte. Une fois le site en ligne, ils affichent le logo officiel sur sa plaque blanche (`public/brand/logo-email.png`, au format PNG pour que toutes les messageries l'affichent). En local, une messagerie ne peut pas joindre `localhost` : le nom s'affiche alors en texte. Le nom utilisé est uniquement « MWN BARBER ».

| Modèle | Objet | Destinataire | Déclencheur |
|---|---|---|---|
| `admin_new_request` | Nouvelle demande de réservation — MWN BARBER | Barbier | Demande en ligne. Bouton **« Voir la réservation »** |
| `request_received` | Demande reçue — MWN BARBER | Client | Demande en ligne, si l'accusé de réception est activé. Indique clairement que **ce n'est pas une confirmation** |
| `accepted` | Ta demande a été acceptée — MWN BARBER | Client | Acceptation. Bouton **« Confirmer mon rendez-vous »** (lien à usage unique, limité dans le temps) |
| `confirmed` | Rendez-vous confirmé — MWN BARBER | Client | Confirmation par le client, ou rendez-vous manuel avec envoi. **Adresse du salon révélée** et fichier `.ics` joint |
| `refused` | Mise à jour de ta demande — MWN BARBER | Client | Refus, avec un motif facultatif |
| `cancelled` | Rendez-vous annulé — MWN BARBER | Client | Annulation par le barbier, ou confirmation de l'annulation faite par le client |
| `admin_client_cancelled` | Annulation d'un client — MWN BARBER | Barbier | Le client annule depuis son lien de suivi |
| `modified` | Ton rendez-vous a été modifié — MWN BARBER | Client | Modification ou déplacement, si le barbier choisit de prévenir. `.ics` à jour si le rendez-vous est confirmé |
| `expired` | Demande expirée / Rendez-vous non confirmé — MWN BARBER | Client | Pas de réponse dans le délai, ou acceptation non confirmée à temps |
| `reminder` | Rappel : ton rendez-vous — MWN BARBER | Client | Uniquement si les rappels sont activés (désactivés par défaut) |

Règles appliquées dans les modèles, vérifiées par les tests unitaires :

- l'adresse du salon n'apparaît que dans les e-mails d'un rendez-vous **confirmé** ;
- la note interne du barbier n'est jamais incluse ;
- toutes les données saisies par les clients sont échappées (pas d'injection HTML).

### Destinataire

Les e-mails client d'une réservation partent à l'adresse saisie pour **cette** demande. Si la personne est déjà connue (même nom, même téléphone) mais a donné une autre adresse, la réservation garde cette adresse (`contact_email`) et tous ses e-mails y partent. La fiche client, elle, n'est pas modifiée : un visiteur ne peut pas détourner les e-mails d'un autre client.

### Mode test de Resend

Sans domaine vérifié, l'adresse d'envoi `onboarding@resend.dev` n'envoie **qu'à l'adresse du compte Resend**. Les autres destinataires sont refusés par Resend (erreur 403) : l'e-mail apparaît alors en « Échec » dans l'administration. Pour écrire aux clients, il faut un domaine vérifié (voir [Configuration](#configuration)).

## Fiabilité de l'envoi

Les e-mails ne sont jamais envoyés « au fil de l'eau » depuis une page.

1. Chaque action en base (demande, acceptation, etc.) **ajoute l'e-mail à une file** (`email_outbox`), dans la même transaction. Si l'action échoue, aucun e-mail ne part. Si l'e-mail échoue, l'action reste valide : **un échec d'envoi ne supprime ni ne modifie jamais une réservation**.
2. Juste après la réponse au visiteur, le serveur vide la file (`after()` de Next.js). La tâche planifiée la vide aussi à chaque passage.
3. Plusieurs traitements en parallèle ne prennent jamais le même e-mail (`for update skip locked`, vérifié par un test).
4. **Idempotence** :
   - chaque e-mail a une clé unique, par exemple `admin_new:<id>` ou `confirmed:<id>`. La même action ne met donc jamais deux fois le même e-mail en file ;
   - cette clé est transmise à Resend (en-tête `Idempotency-Key`). Une nouvelle tentative après une coupure réseau ne produit donc pas de doublon.
5. **Nouvelles tentatives** :
   - les erreurs temporaires (réseau, 429, 5xx, clé refusée) sont retentées après 1, 5, 15, 60, 180 puis 360 minutes, soit 6 essais ;
   - une erreur définitive (adresse refusée, 422…) arrête aussitôt les essais.
6. **Chaque tentative est journalisée** (`email_attempts`) : date, code HTTP, erreur, identifiant Resend.
7. **« Envoyé » n'est affiché que si Resend a accepté le message** et renvoyé un identifiant. Sinon, la fiche de réservation affiche l'un des états suivants :
   - « En file d'envoi » ;
   - « Nouvel essai à HH:MM » ;
   - « Échec » ;
   - « Non envoyé » : l'e-mail n'a plus lieu d'être, par exemple un rappel pour un rendez-vous annulé.

   Les pages publiques ne prétendent pas non plus qu'un e-mail est parti : elles disent qu'il « arrive ».
8. **Échec définitif** :
   - une notification « E-mail non envoyé » apparaît dans l'admin, et l'échec est listé dans **Notifications** ;
   - le bouton **Renvoyer** remet l'e-mail en file ;
   - pour un e-mail « acceptée », un **nouveau lien de confirmation** est créé et l'ancien est désactivé : le lien n'est jamais conservé en clair après l'envoi.

## Tester sans envoyer de vrais e-mails

La pile locale démarre un faux Resend (`scripts/local-stack/mock-resend.mjs`, port 54330). Il :

- stocke les e-mails reçus (`GET /__emails`) ;
- peut simuler des pannes (`POST /__fail`) ;
- respecte l'idempotence comme Resend.

Pour l'utiliser, mettre `RESEND_API_URL=http://127.0.0.1:54330`. Les tests d'intégration et de bout en bout s'en servent. Aucun e-mail réel n'a été envoyé pendant le développement.
