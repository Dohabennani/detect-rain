import { Injectable, inject, computed } from "@angular/core";
import { TerrasseService } from "./terrasse.service";
import { parseHistory, filterHistory } from "../models/terrasse";
@Injectable({ providedIn: "root" })
export class HistoriqueService {
  private terrasse = inject(TerrasseService);
  readonly events = computed(() =>
    parseHistory(this.terrasse.data()?.historique),
  );
  filter(date: string) {
    return filterHistory(this.events(), date);
  }
}
