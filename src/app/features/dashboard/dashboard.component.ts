import { Component, inject } from "@angular/core";
import { DatePipe } from "@angular/common";
import { RouterLink } from "@angular/router";
import { TerrasseService } from "../../core/services/terrasse.service";
import { HistoriqueService } from "../../core/services/historique.service";
import { roofLabel } from "../../core/models/terrasse";
import { IconComponent } from "../../shared/components/icon.component";
import { SimulationComponent } from "../../shared/components/simulation.component";
@Component({
  selector: "app-dashboard",
  standalone: true,
  imports: [DatePipe, RouterLink, IconComponent, SimulationComponent],
  templateUrl: "./dashboard.component.html",
})
export class DashboardComponent {
  readonly terrasse = inject(TerrasseService);
  readonly history = inject(HistoriqueService);
  readonly roofLabel = roofLabel;
  get moving() {
    return this.terrasse.data()?.toit?.etat?.endsWith("_en_cours") ?? false;
  }
  get lastSignal() {
    return this.terrasse.data()?.connexion?.dernierSignal || 0;
  }
  get rainKnown() {
    return (
      this.lastSignal > 0 &&
      typeof this.terrasse.data()?.capteurs?.pluieDetectee === "boolean"
    );
  }
  get statusLabel() {
    return this.terrasse.status() === "online"
      ? "Arduino connecté"
      : this.terrasse.status() === "offline"
        ? "Arduino hors ligne"
        : "Connexion Arduino inconnue";
  }
  eventIcon(type: string) {
    return type.includes("pluie")
      ? "rain"
      : type === "systeme"
        ? "activity"
        : "roof";
  }
}
