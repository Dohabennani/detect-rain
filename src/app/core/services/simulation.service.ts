import { Injectable, inject, signal, effect, DestroyRef } from "@angular/core";
import { ref, runTransaction, push, serverTimestamp } from "firebase/database";
import { FirebaseService } from "./firebase.service";
import { AuthService } from "./auth.service";
import { RoofState, eventLabels, EventType } from "../models/terrasse";
import { environment } from "../../../environments/environment";
@Injectable({ providedIn: "root" })
export class SimulationService {
  private firebase = inject(FirebaseService);
  private auth = inject(AuthService);
  readonly enabled = !environment.production && environment.simulation;
  readonly heartbeat = signal(false);
  private generation = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  constructor() {
    effect(
      () => {
        this.auth.user();
        this.stop();
      },
      { allowSignalWrites: true },
    );
    inject(DestroyRef).onDestroy(() => this.stop());
  }
  stop() {
    this.generation++;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    this.heartbeat.set(false);
  }
  private target() {
    const user = this.auth.user();
    if (!this.enabled || !user || user.isAnonymous || !this.firebase.db)
      throw new Error("Simulation indisponible");
    return ref(this.firebase.db, `users/${user.uid}/terrasse`);
  }
  private async change(
    section: "capteurs" | "toit" | "connexion",
    values: Record<string, unknown>,
    type: EventType,
    message: string,
  ) {
    const target = this.target();
    const key = push(
      ref(
        this.firebase.db!,
        `users/${this.auth.user()!.uid}/terrasse/historique`,
      ),
    ).key!;
    await runTransaction(
      target,
      (current) => {
        if (!current) return;
        const old = current[section] || {};
        // Reapplying offline does not create another transition.
        if (
          section === "connexion" &&
          typeof values["dernierSignal"] === "number" &&
          typeof old.dernierSignal === "number" &&
          old.dernierSignal > 0 &&
          Date.now() - old.dernierSignal > environment.heartbeatTimeoutMs
        )
          return;
        if (Object.entries(values).every(([k, v]) => old[k] === v)) return;
        const stateChanged =
          section !== "capteurs" ||
          old.pluieDetectee !== values["pluieDetectee"];
        return {
          ...current,
          [section]: { ...old, ...values },
          historique: stateChanged
            ? {
                ...current.historique,
                [key]: {
                  type,
                  message: `[Simulation] ${message}`,
                  timestamp: serverTimestamp(),
                },
              }
            : current.historique,
        };
      },
      { applyLocally: false },
    );
  }
  rain(wet: boolean, value: number) {
    if (!Number.isFinite(value) || value < 0)
      throw new Error("Valeur brute invalide");
    return this.change(
      "capteurs",
      { pluieDetectee: wet, pluieValeur: value },
      wet ? "pluie_detectee" : "fin_pluie",
      wet ? "Pluie détectée" : "Fin de pluie",
    );
  }
  roof(state: RoofState) {
    const types: Record<RoofState, EventType> = {
      ouvert: "toit_ouvert",
      ferme: "toit_ferme",
      ouverture_en_cours: "ouverture_en_cours",
      fermeture_en_cours: "fermeture_en_cours",
    };
    return this.change(
      "toit",
      { etat: state },
      types[state],
      eventLabels[types[state]],
    );
  }
  async online() {
    if (this.heartbeat()) return;
    this.stop();
    const generation = this.generation;
    const uid = this.auth.user()?.uid;
    await this.change(
      "connexion",
      { dernierSignal: serverTimestamp() },
      "systeme",
      "Signal Arduino simulé",
    );
    if (generation !== this.generation || uid !== this.auth.user()?.uid) return;
    this.heartbeat.set(true);
    this.timer = setInterval(() => {
      if (uid !== this.auth.user()?.uid) {
        this.stop();
        return;
      }
      runTransaction(
        ref(this.firebase.db!, `users/${uid}/terrasse/connexion/dernierSignal`),
        () => serverTimestamp(),
        { applyLocally: false },
      ).catch(() => this.stop());
    }, 10000);
  }
  async offline() {
    this.stop();
    await this.change(
      "connexion",
      { dernierSignal: Date.now() - environment.heartbeatTimeoutMs - 60000 },
      "systeme",
      "Arduino hors ligne simulé",
    );
  }
}
