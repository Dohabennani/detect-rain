import { Component, inject, signal } from "@angular/core";
import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService, authError } from "../../core/services/auth.service";
import { LogoComponent } from "../../shared/components/logo.component";
import { IconComponent } from "../../shared/components/icon.component";
@Component({
  selector: "app-auth",
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LogoComponent, IconComponent],
  templateUrl: "./auth.component.html",
})
export class AuthComponent {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  readonly register = this.router.url.startsWith("/register");
  readonly show = signal(false);
  readonly busy = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly recovery = signal(false);
  readonly form = this.fb.nonNullable.group({
    name: [""],
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required]],
    confirm: [""],
  });
  constructor() {
    if (this.register) {
      this.form.controls.name.addValidators([
        Validators.required,
        Validators.maxLength(80),
        Validators.pattern(/\S/),
      ]);
      this.form.controls.password.addValidators([
        Validators.minLength(10),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+$/),
      ]);
      this.form.controls.confirm.addValidators(Validators.required);
    }
  }
  async submit() {
    this.error.set("");
    this.notice.set("");
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set("Vérifiez les champs du formulaire.");
      return;
    }
    const v = this.form.getRawValue();
    if (this.register && v.password !== v.confirm) {
      this.error.set("Les mots de passe ne correspondent pas.");
      return;
    }
    this.busy.set(true);
    try {
      if (this.register)
        await this.auth.register(v.name.trim(), v.email.trim(), v.password);
      else await this.auth.login(v.email.trim(), v.password);
      await this.router.navigateByUrl("/dashboard");
    } catch (e) {
      this.error.set(authError(e));
      this.recovery.set(!!this.auth.user());
    } finally {
      this.busy.set(false);
    }
  }
  async retry() {
    this.busy.set(true);
    this.error.set("");
    try {
      await this.auth.ensureTerrasse();
      await this.router.navigateByUrl("/dashboard");
    } catch (e) {
      this.error.set(authError(e));
    } finally {
      this.busy.set(false);
    }
  }
  async reset() {
    const email = this.form.controls.email;
    email.markAsTouched();
    if (email.invalid) {
      this.error.set(
        "Renseignez une adresse e-mail valide pour recevoir le lien.",
      );
      return;
    }
    this.busy.set(true);
    this.error.set("");
    try {
      await this.auth.reset(email.value.trim());
      this.notice.set(
        "Si un compte correspond à cette adresse, un lien de réinitialisation vous sera envoyé.",
      );
    } catch (e) {
      this.error.set(authError(e));
    } finally {
      this.busy.set(false);
    }
  }
}
