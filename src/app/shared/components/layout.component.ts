import { HistoriqueService } from "../../core/services/historique.service";
import { Component, inject, signal, effect, computed } from "@angular/core";
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from "@angular/router";
import { AuthService } from "../../core/services/auth.service";
import { SimulationService } from "../../core/services/simulation.service";
import { IconComponent } from "./icon.component";
import { LogoComponent } from "./logo.component";
@Component({
  selector: "app-layout",
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    IconComponent,
    LogoComponent,
  ],
  template: `<div class="app-shell">
    <aside class="sidebar">
      <a
        routerLink="/dashboard"
        class="brand-link"
        aria-label="Terrasse Connectée, accueil"
        ><app-logo
      /></a>
      <button
        class="icon-button mobile-logout"
        (click)="logout()"
        aria-label="Se déconnecter"
        [disabled]="busy()"
      >
        <app-icon name="logout" [size]="20" />
      </button>
      <div class="sidebar-caption">VOTRE ESPACE CONNECTÉ</div>
      <nav aria-label="Navigation principale">
        <a routerLink="/dashboard" routerLinkActive="active"
          ><app-icon name="house" />Tableau de bord<app-icon
            class="nav-chevron"
            name="chevron"
            [size]="17" /></a
        ><a routerLink="/historique" routerLinkActive="active"
          ><app-icon name="history" />Historique<app-icon
            class="nav-chevron"
            name="chevron"
            [size]="17"
        /></a>
      </nav>
      <div class="sidebar-bottom">
        <div class="project-note">
          <app-icon name="shield" />
          <div>
            Votre terrasse, protégée<small>Automatisme géré par Arduino</small>
          </div>
        </div>
        <div class="user">
          <span class="avatar">{{
            (auth.user()?.displayName || auth.user()?.email || "U")
              .slice(0, 1)
              .toUpperCase()
          }}</span>
          <div>
            <strong>{{ auth.user()?.displayName || "Mon compte" }}</strong
            ><small>{{ auth.user()?.email }}</small>
          </div>
          <button
            class="icon-button"
            (click)="logout()"
            aria-label="Se déconnecter"
            [disabled]="busy()"
          >
            <app-icon name="logout" [size]="20" />
          </button>
        </div>
        @if (error()) {
          <p role="alert">{{ error() }}</p>
        }
      </div>
    </aside>
    <main class="workspace">
      <header class="topbar">
        <span>MON ESPACE <span class="slash">/</span> Terrasse connectée</span
        ><span class="project-tag">Projet Arduino IoT</span>
      </header>
      @if (sim.enabled) {
        <div class="simulation-banner">
          <span class="dot"></span><strong>Mode simulation</strong
          ><span>Données de test · aucun matériel physique connecté</span>
        </div>
      }
      @if (!sim.enabled && hasSimulatedData()) {
        <div class="simulation-banner" role="status">
          <app-icon name="alert" [size]="16" /><strong
            >Données simulées présentes</strong
          ><span
            >L’historique contient des simulations. Confirmez les états avec le
            matériel.</span
          >
        </div>
      }
      <div class="page-content"><router-outlet /></div>
      <footer class="app-footer">
        Terrasse Connectée
        <span>Surveillance en temps réel · Automatisme Arduino</span>
      </footer>
    </main>
  </div>`,
})
export class LayoutComponent {
  readonly auth = inject(AuthService);
  readonly sim = inject(SimulationService);
  private history = inject(HistoriqueService);
  readonly hasSimulatedData = computed(() =>
    this.history
      .events()
      .some((event) => event.message.startsWith("[Simulation]")),
  );
  private router = inject(Router);
  readonly busy = signal(false);
  readonly error = signal("");
  constructor() {
    effect(() => {
      if (!this.auth.user()) void this.router.navigateByUrl("/login");
    });
  }
  async logout() {
    this.busy.set(true);
    try {
      await this.auth.logout();
      this.sim.stop();
      await this.router.navigateByUrl("/login");
    } catch {
      this.error.set("Déconnexion impossible. Réessayez.");
    } finally {
      this.busy.set(false);
    }
  }
}
