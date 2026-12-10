import "@angular/compiler";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createEnvironmentInjector,
  runInInjectionContext,
  Injector,
  EnvironmentInjector,
} from "@angular/core";
import {
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from "@angular/router";
import { AuthService } from "../src/app/core/services/auth.service";
import { authGuard } from "../src/app/core/guards/auth.guard";

async function checkGuard(
  user: unknown,
  initialized: Promise<void> = Promise.resolve(),
) {
  const redirect = { redirect: "/login" };
  const injector = createEnvironmentInjector(
    [
      { provide: AuthService, useValue: { user: () => user, initialized } },
      { provide: Router, useValue: { createUrlTree: () => redirect } },
    ],
    Injector.NULL as EnvironmentInjector,
  );
  try {
    return await runInInjectionContext(injector, () =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  } finally {
    injector.destroy();
  }
}
test("Route privée : session absente redirigée vers login", async () => {
  assert.deepEqual(await checkGuard(null), { redirect: "/login" });
});
test("Route privée : utilisateur anonyme refusé", async () => {
  assert.deepEqual(await checkGuard({ uid: "anonymous", isAnonymous: true }), {
    redirect: "/login",
  });
});
test("Route privée : utilisateur identifié autorisé", async () => {
  assert.equal(await checkGuard({ uid: "user-a", isAnonymous: false }), true);
});
test("Le guard attend la restauration de session", async () => {
  let release!: () => void;
  const initialization = new Promise<void>((resolve) => (release = resolve));
  let finished = false;
  const result = checkGuard(
    { uid: "user-a", isAnonymous: false },
    initialization,
  ).then((value) => {
    finished = true;
    return value;
  });
  await Promise.resolve();
  assert.equal(finished, false);
  release();
  assert.equal(await result, true);
});
