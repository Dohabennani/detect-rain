import { config } from "dotenv";
import { mkdirSync, writeFileSync } from "node:fs";
config();
const fields = {
  apiKey: "FIREBASE_API_KEY",
  authDomain: "FIREBASE_AUTH_DOMAIN",
  databaseURL: "FIREBASE_DATABASE_URL",
  projectId: "FIREBASE_PROJECT_ID",
  storageBucket: "FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "FIREBASE_MESSAGING_SENDER_ID",
  appId: "FIREBASE_APP_ID",
};
const firebase = Object.fromEntries(
  Object.entries(fields).map(([k, v]) => [k, process.env[v]?.trim() || ""]),
);
const missing = Object.values(fields).filter((k) => !process.env[k]?.trim());
if (
  firebase.databaseURL &&
  !/^https:\/\/[^/]+\.firebasedatabase\.app\/?$|^https:\/\/[^/]+\.firebaseio\.com\/?$/.test(
    firebase.databaseURL,
  )
)
  throw new Error(
    "FIREBASE_DATABASE_URL doit être une URL Realtime Database HTTPS.",
  );
const timeout = Number(process.env.HEARTBEAT_TIMEOUT_MS || 30000);
if (!Number.isFinite(timeout) || timeout < 1000)
  throw new Error("HEARTBEAT_TIMEOUT_MS doit être >= 1000.");
mkdirSync("src/environments", { recursive: true });
writeFileSync(
  "src/environments/firebase.generated.ts",
  `// Généré automatiquement. Ne pas versionner.\nexport const generated: {firebase: Record<string,string>; missing: string[]; heartbeatTimeoutMs: number; simulation: boolean; emulators: boolean} = ${JSON.stringify({ firebase, missing, heartbeatTimeoutMs: timeout, simulation: process.env.ENABLE_SIMULATION === "true", emulators: process.env.USE_FIREBASE_EMULATORS === "true" }, null, 2)};\n`,
);
if (missing.length)
  console.warn(
    "Configuration Firebase incomplète : " +
      missing.join(", ") +
      ". L’application affichera la procédure de configuration.",
  );
