import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { SimulationService } from "../../core/services/simulation.service";
import { RoofState } from "../../core/models/terrasse";
import { IconComponent } from "./icon.component";
@Component({
  selector: "app-simulation",
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `@if (sim.enabled) {
    <section class="simulation-panel">
      <details>
        <summary>
          <span
            ><app-icon name="settings" [size]="20" /> Simulateur de
            développement</span
          ><span class="badge amber">Données simulées</span>
        </summary>
        <p>
          Ces actions écrivent dans votre Realtime Database. Elles ne commandent
          aucun moteur. Les valeurs brutes ci-dessous sont choisies pour le
          test, sans seuil matériel supposé.
        </p>
        <div class="sim-grid">
          <div>
            <label for="raw">Valeur brute simulée</label
            ><input id="raw" type="number" min="0" [(ngModel)]="raw" />
            <div class="button-row">
              <button
                class="secondary"
                (click)="rain(true)"
                [disabled]="busy()"
              >
                Pluie détectée</button
              ><button
                class="secondary"
                (click)="rain(false)"
                [disabled]="busy()"
              >
                Fin de pluie
              </button>
            </div>
          </div>
          <div>
            <label for="roof-sim">État du toit simulé</label
            ><select id="roof-sim" [(ngModel)]="roof">
              <option value="ouvert">Toit ouvert</option>
              <option value="ferme">Toit fermé</option>
              <option value="ouverture_en_cours">Ouverture en cours</option>
              <option value="fermeture_en_cours">
                Fermeture en cours
              </option></select
            ><button class="secondary" (click)="setRoof()" [disabled]="busy()">
              Appliquer l’état
            </button>
          </div>
          <div>
            <label>Signal Arduino simulé</label>
            <div class="button-row">
              <button class="secondary" (click)="online()" [disabled]="busy()">
                Connecté</button
              ><button
                class="secondary"
                (click)="offline()"
                [disabled]="busy()"
              >
                Hors ligne
              </button>
            </div>
            <small>{{
              sim.heartbeat()
                ? "Signal renouvelé toutes les 10 secondes."
                : "Signal automatique arrêté."
            }}</small>
          </div>
        </div>
        @if (message()) {
          <p role="status">{{ message() }}</p>
        }
      </details>
    </section>
  }`,
})
export class SimulationComponent {
  readonly sim = inject(SimulationService);
  raw = 500;
  roof: RoofState = "ouvert";
  readonly busy = signal(false);
  readonly message = signal("");
  private async run(action: () => Promise<void>) {
    this.busy.set(true);
    this.message.set("");
    try {
      await action();
      this.message.set("Simulation enregistrée dans Firebase.");
    } catch {
      this.message.set(
        "Échec de la simulation. Vérifiez votre connexion et vos droits Firebase.",
      );
    } finally {
      this.busy.set(false);
    }
  }
  rain(wet: boolean) {
    return this.run(() => this.sim.rain(wet, Number(this.raw)));
  }
  setRoof() {
    return this.run(() => this.sim.roof(this.roof));
  }
  online() {
    return this.run(() => this.sim.online());
  }
  offline() {
    return this.run(() => this.sim.offline());
  }
}
