# Terrasse Connectée

Application Angular **17.3.12**, standalone, TypeScript strict, Firebase Authentication et Realtime Database. Le moteur reste commandé par l’Arduino. Aucun capteur physique n’a été utilisé pendant le développement.

## Prérequis et installation

Utiliser **Node 20.9+ (20.x)** et npm. La version Node 24 installée sur certaines machines n’est pas dans la matrice de compatibilité Angular 17. Angular 17 et Node 20 sont des versions anciennes : une migration sera à prévoir avant une exploitation durable.

```powershell
cd "C:\Users\pc\Desktop\tp objet connecter doha\terrasse-connectee"
npm.cmd ci
Copy-Item .env.example .env
# Renseigner .env avec la configuration Web Firebase
npm.cmd start
```

Ouvrir http://127.0.0.1:4200. Sous PowerShell, `npm.cmd` évite la restriction d’exécution de `npm.ps1`. Avec un autre shell, `npm` convient.

## Configuration Firebase

Dans Firebase Console → Paramètres du projet → Vos applications → Application Web, récupérer les sept paramètres Web. Activer Authentication → **Email/Mot de passe** (utilisé par l’application) et **Anonyme** (demandé par le TD3), puis créer une Realtime Database en Belgique (`europe-west1`, ne pas utiliser Firestore). Le fournisseur Anonyme peut rester activé sans risque : l’application n’ouvre jamais de session anonyme, le guard les refuse et les règles RTDB les bloquent. Ajouter localhost et le domaine d’hébergement aux domaines autorisés dans Authentication.

Renseigner `.env` :

| Variable                     | Description                                           |
| ---------------------------- | ----------------------------------------------------- |
| FIREBASE_API_KEY             | Clé de configuration Web                              |
| FIREBASE_AUTH_DOMAIN         | Domaine Auth du projet                                |
| FIREBASE_DATABASE_URL        | URL HTTPS de Realtime Database                        |
| FIREBASE_PROJECT_ID          | Identifiant du projet                                 |
| FIREBASE_STORAGE_BUCKET      | Bucket indiqué dans la configuration Web              |
| FIREBASE_MESSAGING_SENDER_ID | Identifiant expéditeur                                |
| FIREBASE_APP_ID              | Identifiant application Web                           |
| ENABLE_SIMULATION            | `true` pour les outils de simulation en développement |
| HEARTBEAT_TIMEOUT_MS         | Délai du signal Arduino, 30000 par défaut             |
| USE_FIREBASE_EMULATORS       | `true` pour les émulateurs locaux en développement    |

Projet connu : `detectrain-9b3c7`. URL connue : `https://detectrain-9b3c7-default-rtdb.europe-west1.firebasedatabase.app/`. Les autres identifiants doivent être renseignés, ils n’ont pas été inventés.

Angular ne lit pas `.env` automatiquement : `scripts/generate-config.mjs` charge dotenv, valide les paramètres et génère `src/environments/firebase.generated.ts` avant `start` ou `build`. Le fichier généré et `.env` sont ignorés par Git. Les variables système ont priorité. Un délai invalide ou une URL incorrecte arrête la génération. Une configuration incomplète autorise la compilation, mais affiche un écran de configuration et désactive les formulaires Firebase. Cela permet d’examiner le projet sans inventer d’identifiants. Relancer le serveur après toute modification du `.env`.

Les paramètres Firebase Web sont publics dans le bundle. Ne jamais mettre une clé privée, un compte de service ou un jeton administrateur dans le frontend.

## Fonctionnement

- `/register` : nom, adresse, mot de passe de 10 caractères avec majuscule, minuscule et chiffre, confirmation.
- `/login` : connexion, affichage du mot de passe et réinitialisation par e-mail.
- `/dashboard` et `/historique` : protégés par un guard attendant l’état Firebase Auth. Les sessions anonymes sont refusées.
- Après inscription **et après chaque connexion**, une transaction initialise uniquement une terrasse absente. Une initialisation ratée est récupérable avec le bouton de reprise ou une connexion ultérieure ; les données existantes ne sont jamais remplacées.
- Les listeners sont nettoyés par l’effet Angular lors d’un changement d’UID ou d’une déconnexion. Les valeurs en mémoire sont vidées. Le simulateur arrête son heartbeat.
- Les données sont écoutées en temps réel avec `onValue`. `.info/connected` renseigne uniquement la liaison Firebase ; l’état Arduino dépend exclusivement du dernier signal. L’heure est corrigée via `.info/serverTimeOffset`.
- Sans signal (`0` ou absent), la connexion est inconnue et les valeurs initiales ne sont pas présentées comme des mesures. Si le signal vieillit, les dernières données restent visibles avec une indication de leur ancienneté.
- La pluie dépend du booléen `pluieDetectee`, jamais d’un seuil numérique imposé. Aucun pourcentage de mouvement n’est calculé.
- L’historique est trié du plus récent au plus ancien et filtré selon la date locale. Les événements incomplets sans timestamp valide sont ignorés ; les types inconnus deviennent des événements système.
- Le navigateur peut conserver les dernières données en mémoire pendant une coupure. Un message indique la perte de liaison et la synchronisation reprend automatiquement. Pas de persistance disque Realtime Database ajoutée.

## Structure des données

Toutes les lectures et écritures utilisent le véritable UID Auth : `users/{uid}/terrasse`.

```json
{
  "users": {
    "UID_FIREBASE_AUTH": {
      "terrasse": {
        "capteurs": { "pluieValeur": 0, "pluieDetectee": false },
        "toit": { "etat": "ouvert" },
        "connexion": { "dernierSignal": 0 },
        "historique": {
          "initialisation": {
            "type": "systeme",
            "message": "Terrasse initialisée — aucune mesure physique reçue",
            "timestamp": 1730000000000
          }
        }
      }
    }
  }
}
```

Les timestamps sont en millisecondes Unix. Le timestamp d’initialisation et ceux des événements simulés utilisent `serverTimestamp()`. Le premier signal reste à zéro tant que le système n’en a pas émis.

## Simulation

Dans `.env`, définir `ENABLE_SIMULATION=true` puis `npm.cmd start`. Créer un compte, ouvrir le dashboard et déplier « Simulateur de développement ».

1. Cliquer « Connecté » : un signal serveur est écrit puis renouvelé toutes les 10 secondes.
2. Choisir une valeur brute et simuler pluie ou fin de pluie. La valeur n’a aucune signification physique imposée.
3. Choisir l’un des quatre états du toit puis « Appliquer l’état ».
4. Cliquer « Hors ligne » pour arrêter le heartbeat et écrire un signal suffisamment ancien.
5. Consulter `/historique` pour voir les événements portant `[Simulation]`.

Le simulateur écrit réellement dans la base du compte connecté. Les états et leurs événements sont modifiés dans une transaction atomique avec clés `push()` uniques. Réappliquer le même état ne crée pas d’événement supplémentaire ; modifier uniquement la valeur brute ne répète pas la détection de pluie. Le renouvellement périodique du heartbeat ne remplit pas l’historique.

Le build **production force simulation=false et emulators=false**, indépendamment du `.env`. Désactiver l’interface ne sécurise pas à lui seul les écritures : utiliser les règles adaptées à l’appareil avant l’exploitation réelle.

### Émulateurs facultatifs

Installer Firebase CLI et Java compatibles avec sa version. Pour une session locale : `npx.cmd firebase-tools@13.35.1 emulators:start --only auth,database --project demo-terrasse`. Mettre `USE_FIREBASE_EMULATORS=true` dans `.env` avec une configuration Web complète de test et `FIREBASE_PROJECT_ID=demo-terrasse`, puis démarrer Angular. Les hôtes codés pour les émulateurs sont 127.0.0.1:9099 (Auth) et 127.0.0.1:9000 (Database). Ne pas mélanger une session d’émulation avec un projet réel. L’émulateur n’est jamais activé en production.

## Règles et sécurité

`database.rules.json` conserve les règles du prototype : propriétaire Auth non anonyme uniquement, aucun accès public ou inter-utilisateur. L’index de l’historique est ajouté. **Ces règles permettent encore au propriétaire de falsifier ses propres capteurs.**

`database.production.rules.json` est une proposition pour la future intégration : lecture propriétaire et écriture réservée à un appareil doté de custom claims `device: true` et `ownerUid`. Ces claims doivent être attribués uniquement par un backend de confiance avec Admin SDK. Aucun compte de service dans Arduino ou Angular. Le provisionnement appareil/backend n’est pas implémenté en l’absence de matériel et d’infrastructure de confiance.

Avec les règles de production, l’initialisation depuis le navigateur est volontairement bloquée. Avant de les activer, transférer `ensureTerrasse` vers une fonction/backend de confiance (création Auth ou endpoint authentifié) et adapter la connexion pour appeler ce backend. L’appareil peut écrire via un backend Admin ou une identité Firebase provisionnée ; il ne doit pas réutiliser le mot de passe propriétaire. Des préférences utilisateur éventuelles devront avoir leur propre chemin et règles limitées ; elles ne font pas partie du schéma imposé actuel.

Le fichier de règles de production n’est **pas** déployé automatiquement par `firebase.json`. La version actuelle est un prototype complet à tester avec les règles de développement ; la transition vers les règles appareil exige le backend indiqué ci-dessus.

## Build, tests et déploiement

```powershell
npm.cmd test
npm.cmd run build:dev
npm.cmd run build
```

Le build par défaut est la production. Sortie : `dist/terrasse-connectee/browser`. Les 12 tests unitaires vérifient la péremption du signal, les états inconnus, les quatre états du toit, le tri/nettoyage d’historique et le filtre par journée locale, le nettoyage des données invalides, les guards (session absente, anonyme, identifiée et restauration de session) et la validation de configuration.

Déploiement Hosting avec `ng deploy` (méthode du TD3, builder `@angular/fire:deploy`) :

```powershell
npx.cmd firebase-tools@13.35.1 login
npm.cmd run deploy
# Seulement si les règles prototype sont bien celles souhaitées :
npm.cmd run deploy:rules
```

`npm.cmd run deploy` génère la configuration depuis `.env`, puis lance `ng deploy` : build production et envoi vers la cible Hosting `terrasse-connectee` (site `detectrain-9b3c7`, déclarée dans `.firebaserc` et `firebase.json`). L’URL affichée en fin de commande est celle à transmettre, normalement `https://detectrain-9b3c7.web.app`. Utiliser `npm.cmd run deploy` plutôt que `ng deploy` seul, qui ne régénère pas `firebase.generated.ts`.

Le déploiement direct reste possible sans Angular Fire :

```powershell
npm.cmd run build
npx.cmd firebase-tools@13.35.1 deploy --only hosting:terrasse-connectee --project detectrain-9b3c7
```

`@angular/fire` sert uniquement au builder de déploiement : l’application utilise toujours le SDK `firebase` modulaire. La cible Hosting garde `public` au lieu du mode `source`/`frameworksBackend` du TD3, qui demande l’option expérimentale `webframeworks` de Firebase CLI et contournerait l’étape de génération de configuration.

`firebase.json` contient la réécriture SPA vers `index.html` et des en-têtes de sécurité. Seuls les scripts `deploy` et `deploy:rules` déploient ; `start`, `build` et `test` ne déploient rien. Ne pas déployer les règles prototype pour une utilisation matérielle sensible sans le durcissement décrit ci-dessus.

### Changer de projet Firebase

Créer l’application Web dans le nouveau projet, activer Email/Mot de passe et Realtime Database. Remplacer les sept variables de `.env`. Remplacer `detectrain-9b3c7` par le nouvel identifiant dans `.firebaserc` (projet par défaut et cible Hosting), dans les options `deploy` de `angular.json` et dans le script `deploy:rules` de `package.json`. Déployer les règles adaptées, ajouter les domaines Auth, reconstruire puis redéployer Hosting. Les comptes et les données restent dans leur projet d’origine ; aucune migration automatique n’est réalisée.

## Intégration Arduino ultérieure

Le firmware/backend devra écrire les champs existants sans les renommer : `capteurs/pluieValeur`, `capteurs/pluieDetectee`, `toit/etat`, `connexion/dernierSignal`. Envoyer un heartbeat plus fréquent que le délai configuré, par exemple toutes les 10 secondes pour 30 secondes de délai. Calculer la détection côté matériel selon le capteur réellement utilisé. Émettre les transitions et l’historique atomiquement, avec des clés uniques et timestamps serveur via le backend ou SDK adapté. Les commandes moteur restent exclusivement gérées par le firmware. Le frontend n’envoie pas de commande matérielle.

## Organisation

`core/models` : contrats et fonctions de domaine ; `core/services` : Auth, Firebase, Terrasse, Historique et Simulation ; `core/guards` : contrôle de session ; `shared/components` : layout, logo, icônes et simulateur ; `features/auth`, `features/dashboard`, `features/historique` : écrans. Les deux images originales de référence sont conservées dans `references/`. Le grand visuel du dashboard est une illustration SVG locale, pas un flux vidéo ni une photographie d’une installation réelle.

## Vérification manuelle avec Firebase configuré

Créer deux comptes A et B et vérifier l’isolation des données ; tenter une lecture du chemin B avec la session A (doit être refusée). Vérifier le refus des anonymes, la mise à jour instantanée depuis la console, le nettoyage après déconnexion, le mot de passe oublié, la récupération après échec d’initialisation et une coupure réseau. Tester le dashboard et l’historique à 375 px, 768 px et sur ordinateur. Ces parcours nécessitent des identifiants Firebase valides et ne sont pas couverts par les seuls tests de domaine.

## Documentation officielle

- [Compatibilité Angular / Node / TypeScript](https://angular.dev/reference/versions)
- [Lectures, transactions et écritures Realtime Database](https://firebase.google.com/docs/database/web/read-and-write)
- [Authentification par mot de passe](https://firebase.google.com/docs/auth/web/password-auth)

Le compte rendu des controles effectivement executes et de leurs limites est disponible dans [VERIFICATION.md](VERIFICATION.md).
