import { Injectable, inject, signal } from "@angular/core";
import {
  User,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { ref, runTransaction, serverTimestamp } from "firebase/database";
import { FirebaseService } from "./firebase.service";
export function authError(error: unknown): string {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    "auth/email-already-in-use":
      "Cette adresse est déjà utilisée. Connectez-vous pour réessayer l’initialisation de votre terrasse.",
    "auth/user-not-found": "Adresse e-mail ou mot de passe incorrect.",
    "auth/wrong-password": "Adresse e-mail ou mot de passe incorrect.",
    "auth/operation-not-allowed":
      "Activez la connexion e-mail/mot de passe dans Firebase Authentication.",
    "auth/invalid-credential": "Adresse e-mail ou mot de passe incorrect.",
    "auth/invalid-email": "L’adresse e-mail est invalide.",
    "auth/weak-password": "Choisissez un mot de passe plus robuste.",
    "auth/network-request-failed": "Connexion réseau indisponible. Réessayez.",
    "auth/too-many-requests":
      "Trop de tentatives. Patientez avant de réessayer.",
    "auth/user-disabled": "Ce compte est désactivé.",
    PERMISSION_DENIED:
      "Accès aux données refusé. Vérifiez les règles Firebase.",
  };
  return (
    messages[code || ""] ||
    "L’opération a échoué. Vérifiez votre connexion et la configuration Firebase, puis réessayez."
  );
}
@Injectable({ providedIn: "root" })
export class AuthService {
  readonly firebase = inject(FirebaseService);
  readonly user = signal<User | null>(null);
  readonly initialized: Promise<void>;
  constructor() {
    this.initialized = new Promise((resolve) => {
      if (!this.firebase.auth) {
        resolve();
        return;
      }
      onAuthStateChanged(
        this.firebase.auth,
        (u) => {
          this.user.set(u && !u.isAnonymous ? u : null);
          resolve();
        },
        () => resolve(),
      );
    });
  }
  async ensureTerrasse() {
    const user = this.user();
    if (!user || !this.firebase.db) throw new Error("Authentification requise");
    await runTransaction(
      ref(this.firebase.db, `users/${user.uid}/terrasse`),
      (current) =>
        current ?? {
          capteurs: { pluieValeur: 0, pluieDetectee: false },
          toit: { etat: "ouvert" },
          connexion: { dernierSignal: 0 },
          historique: {
            initialisation: {
              type: "systeme",
              message: "Terrasse initialisée — aucune mesure physique reçue",
              timestamp: serverTimestamp(),
            },
          },
        },
      { applyLocally: false },
    );
  }
  async register(name: string, email: string, password: string) {
    if (!this.firebase.auth) throw new Error("Configuration manquante");
    const credential = await createUserWithEmailAndPassword(
      this.firebase.auth,
      email,
      password,
    );
    this.user.set(credential.user);
    await updateProfile(credential.user, { displayName: name });
    await this.ensureTerrasse();
  }
  async login(email: string, password: string) {
    if (!this.firebase.auth) throw new Error("Configuration manquante");
    const credential = await signInWithEmailAndPassword(
      this.firebase.auth,
      email,
      password,
    );
    this.user.set(credential.user);
    await this.ensureTerrasse();
  }
  async logout() {
    if (this.firebase.auth) await signOut(this.firebase.auth);
    this.user.set(null);
  }
  async reset(email: string) {
    if (!this.firebase.auth) throw new Error("Configuration manquante");
    await sendPasswordResetEmail(this.firebase.auth, email);
  }
}
