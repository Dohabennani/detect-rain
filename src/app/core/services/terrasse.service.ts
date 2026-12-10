import {
  Injectable,
  inject,
  signal,
  computed,
  effect,
  DestroyRef,
} from "@angular/core";
import { onValue, ref } from "firebase/database";
import { AuthService } from "./auth.service";
import { FirebaseService } from "./firebase.service";
import { Terrasse, connectionState, parseTerrasse } from "../models/terrasse";
import { environment } from "../../../environments/environment";
@Injectable({ providedIn: "root" })
export class TerrasseService {
  private auth = inject(AuthService);
  private firebase = inject(FirebaseService);
  readonly data = signal<Terrasse | null>(null);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly connected = signal(false);
  readonly now = signal(Date.now());
  private offset = 0;
  readonly status = computed(() =>
    connectionState(
      this.data()?.connexion?.dernierSignal,
      this.now(),
      environment.heartbeatTimeoutMs,
    ),
  );
  constructor() {
    const timer = setInterval(
      () => this.now.set(Date.now() + this.offset),
      1000,
    );
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    effect(
      (onCleanup) => {
        const user = this.auth.user();
        this.data.set(null);
        this.connected.set(false);
        this.error.set("");
        this.loading.set(!!user);
        if (!user || !this.firebase.db) return;
        const db = this.firebase.db;
        const off = onValue(
          ref(db, `users/${user.uid}/terrasse`),
          (s) => {
            this.data.set(parseTerrasse(s.val()));
            this.loading.set(false);
            this.error.set("");
          },
          () => {
            this.error.set(
              "Impossible de lire votre terrasse. Vérifiez la connexion et les règles Firebase.",
            );
            this.loading.set(false);
          },
        );
        const connection = onValue(ref(db, ".info/connected"), (s) =>
          this.connected.set(s.val() === true),
        );
        const clock = onValue(ref(db, ".info/serverTimeOffset"), (s) => {
          this.offset = Number(s.val()) || 0;
          this.now.set(Date.now() + this.offset);
        });
        onCleanup(() => {
          off();
          connection();
          clock();
        });
      },
      { allowSignalWrites: true },
    );
  }
  // Les écritures d’initialisation sont centralisées dans AuthService.ensureTerrasse.
  initialize() {
    return this.auth.ensureTerrasse();
  }
}
