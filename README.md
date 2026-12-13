# Detect Rain

Detect Rain est un prototype de tableau de bord pour une terrasse équipée d’un toit motorisé. L’idée est de pouvoir vérifier à distance si de la pluie a été détectée, si le toit est fermé et à quand remonte le dernier signal du système.

Le tableau de bord affiche l’état du toit en temps réel. Si le système passe hors ligne, l’écran conserve le dernier état connu du toit. Un historique permet de retrouver les épisodes de pluie, les changements d’état du toit et les pertes de signal, avec un filtre par date.

L’interface est développée en Angular et TypeScript. Firebase Realtime Database transmet les changements au tableau de bord. Pour la démo, un simulateur permet de rejouer une averse, un changement d’état du toit ou une perte de signal. Le capteur et le moteur font partie du système envisagé. La version présentée ici utilise des données simulées.
