# Verification du 9 novembre 2026

## Verifications executees

- Dependances installees ; package-lock.json genere.
- Execution avec Node 20.20.2.
- Compilation Angular 17.3.12 en developpement : reussie.
- Serveur ng serve et recompilation des derniers changements : reussis.
- Reponses HTTP 200 pour /login et /historique ; document avec app-root et langue fr.
- Build final de production : reussi sans erreur, sortie dist/terrasse-connectee/browser.
- Bundle initial de production : environ 516 kB bruts, 139 kB de transfert estimes par Angular CLI.
- Commande npm test : 12 tests reussis, 0 echec. Le script genere automatiquement la configuration et fonctionne sous Windows sans glob shell.
- Tests : validation .env (absence, URL invalide, delai invalide), peremption du signal Arduino, historique malforme et tri, filtre de journee locale, quatre etats du toit, normalisation des donnees RTDB, guard sans session, guard anonyme, guard identifie, attente de restauration de session.
- JSON de configuration et des deux fichiers de regles : syntaxe valide. Cela ne remplace pas une execution des regles dans Firebase.
- Aucun marqueur de cle privee dans les sources TypeScript. Aucun import Firestore.
- Serveur de verification arrete apres les controles.
- Aucun deploiement Firebase execute.

## Verifications non executees

Les identifiants Web Firebase complets ne sont pas fournis. Aucun test distant d'inscription, d'e-mail de reinitialisation, de transaction, de listener, d'isolation entre comptes ou de simulateur n'a ete execute. Les emulators Firebase n'ont pas ete lances. Le nettoyage des listeners et la desactivation de la simulation en production ont ete controles dans les sources, sans test d'integration Firebase.

Le navigateur de verification est indisponible dans cet environnement (hote navigateur et canal natif inaccessibles). Le rendu visuel, le clavier et le responsive ne sont donc pas confirmes par une session navigateur. Les media queries et les templates sont presents et compilent. Le grand visuel du dashboard est une illustration SVG locale ; il ne reproduit pas la photographie de reference.

## Avant utilisation

Renseigner dans .env : FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID et FIREBASE_APP_ID. Project ID et Database URL connus sont deja renseignes. Relancer npm.cmd start. Suivre les parcours manuels du README avec deux comptes distincts.

Les regles actives du prototype autorisent chaque proprietaire non anonyme a modifier ses propres capteurs. Le fichier database.production.rules.json reserve les ecritures a un appareil avec custom claims ; il exige au prealable un provisionnement et une initialisation via backend de confiance. Il n'est pas active automatiquement.
