import { Component } from "@angular/core";
@Component({
  selector: "app-logo",
  standalone: true,
  template: `<span class="brand"
    ><svg
      viewBox="0 0 76 70"
      width="65"
      height="60"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M28 13q13-14 26 0M34 19q7-8 14 0"
        stroke="#16bdc0"
        stroke-width="4"
      />
      <circle cx="41" cy="25" r="2" fill="#16bdc0" />
      <path
        d="m7 43 30-13 31 13-30 12L7 43v23m31-11v15m30-27v23M7 43h61M18 44l29-11M28 48l29-11"
        stroke="currentColor"
        stroke-width="2.8"
        stroke-linejoin="round"
      /></svg
    ><span>Terrasse<br />Connectée<span class="brand-dot">.</span></span></span
  >`,
})
export class LogoComponent {}
