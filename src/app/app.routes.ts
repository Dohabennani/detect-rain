import { Routes } from "@angular/router";
import { authGuard } from "./core/guards/auth.guard";
export const routes: Routes = [
  {
    path: "login",
    loadComponent: () =>
      import("./features/auth/auth.component").then((m) => m.AuthComponent),
  },
  {
    path: "register",
    loadComponent: () =>
      import("./features/auth/auth.component").then((m) => m.AuthComponent),
  },
  {
    path: "",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./shared/components/layout.component").then(
        (m) => m.LayoutComponent,
      ),
    children: [
      {
        path: "dashboard",
        loadComponent: () =>
          import("./features/dashboard/dashboard.component").then(
            (m) => m.DashboardComponent,
          ),
      },
      {
        path: "historique",
        loadComponent: () =>
          import("./features/historique/historique.component").then(
            (m) => m.HistoriqueComponent,
          ),
      },
      { path: "", pathMatch: "full", redirectTo: "dashboard" },
    ],
  },
  { path: "**", redirectTo: "dashboard" },
];
