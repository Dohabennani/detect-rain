import { Component, inject, signal, computed } from "@angular/core";
import { DatePipe } from "@angular/common";
import { HistoriqueService } from "../../core/services/historique.service";
import { TerrasseService } from "../../core/services/terrasse.service";
import { filterHistory } from "../../core/models/terrasse";
import { IconComponent } from "../../shared/components/icon.component";
@Component({
  selector: "app-historique",
  standalone: true,
  imports: [DatePipe, IconComponent],
  template: `<div class="page-heading">
      <div>
        <span class="eyebrow">LE JOURNAL DE VOTRE TERRASSE</span>
        <h1>Historique des événements</h1>
        <p>Retrouvez chaque changement, dans l’ordre du plus récent.</p>
      </div>
    </div>
    <div class="history-toolbar">
      <div class="date-filter">
        <app-icon name="calendar" [size]="21" /><label for="date"
          >Filtrer par date</label
        ><input
          type="date"
          id="date"
          [value]="date()"
          (change)="date.set($any($event.target).value)"
        />
      </div>
      @if (date()) {
        <button class="text-button" (click)="date.set('')">
          Toutes les dates
        </button>
      }
      <span class="event-count"
        >{{ events().length }} événement{{
          events().length > 1 ? "s" : ""
        }}</span
      >
    </div>
    @if (terrasse.error()) {
      <div class="message error" role="alert">{{ terrasse.error() }}</div>
    }
    @if (!terrasse.connected() && !terrasse.loading()) {
      <div class="message warning">
        Firebase déconnecté. Cet historique peut être incomplet.
      </div>
    }
    <section class="history-table panel" aria-label="Historique de la terrasse">
      <table>
        <thead>
          <tr>
            <th scope="col">Heure</th>
            <th scope="col">Événement</th>
          </tr>
        </thead>
        <tbody>
          @for (event of events(); track event.id) {
            <tr>
              <td>
                <strong>{{ event.timestamp | date: "HH:mm:ss" }}</strong
                ><small>{{ event.timestamp | date: "d MMM yyyy" }}</small>
              </td>
              <td>
                <span class="table-event"
                  ><span class="event-icon"
                    ><app-icon
                      [name]="
                        event.type.includes('pluie')
                          ? 'rain'
                          : event.type === 'systeme'
                            ? 'activity'
                            : 'roof'
                      "
                      [size]="28" /></span
                  ><span>{{ event.message }}</span></span
                >
              </td>
            </tr>
          }
        </tbody>
      </table>
      @if (terrasse.loading()) {
        <div class="empty" role="status">
          <app-icon name="loader" class="spin" />
          <p>Chargement de l’historique…</p>
        </div>
      } @else if (!events().length) {
        <div class="empty">
          <app-icon name="history" [size]="38" />
          <h2>Aucun événement</h2>
          <p>
            {{
              date()
                ? "Aucun événement à cette date. Essayez une autre journée."
                : "Les événements de votre terrasse apparaîtront ici."
            }}
          </p>
        </div>
      }
    </section>
    <p class="history-note">
      <app-icon name="calendar" [size]="15" />Les dates et heures sont affichées
      dans votre fuseau local.
    </p>`,
})
export class HistoriqueComponent {
  readonly history = inject(HistoriqueService);
  readonly terrasse = inject(TerrasseService);
  readonly date = signal("");
  readonly events = computed(() =>
    filterHistory(this.history.events(), this.date()),
  );
}
