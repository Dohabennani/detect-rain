import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
const script = resolve("scripts/generate-config.mjs");
function generate(overrides: Record<string, string> = {}) {
  const directory = mkdtempSync(join(tmpdir(), "terrasse-config-test-"));
  const env = { ...process.env };
  for (const key of Object.keys(env))
    if (
      key.startsWith("FIREBASE_") ||
      [
        "ENABLE_SIMULATION",
        "HEARTBEAT_TIMEOUT_MS",
        "USE_FIREBASE_EMULATORS",
      ].includes(key)
    )
      delete env[key];
  try {
    const result = spawnSync(process.execPath, [script], {
      cwd: directory,
      env: { ...env, ...overrides },
      encoding: "utf-8",
    });
    let output = "";
    try {
      output = readFileSync(
        join(directory, "src/environments/firebase.generated.ts"),
        "utf-8",
      );
    } catch {}
    return { status: result.status, stderr: result.stderr, output };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
test("Configuration absente : signalee sans inventer des identifiants", () => {
  const result = generate();
  assert.equal(result.status, 0);
  assert.match(result.stderr, /Configuration Firebase incompl/);
  assert.match(result.output, /"apiKey": ""/);
});
test("Configuration : URL incorrecte refusee", () => {
  const result = generate({
    FIREBASE_DATABASE_URL: "http://untrusted.example",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /URL Realtime Database HTTPS/);
});
test("Configuration : delai de signal invalide refuse", () => {
  assert.notEqual(generate({ HEARTBEAT_TIMEOUT_MS: "NaN" }).status, 0);
  assert.notEqual(generate({ HEARTBEAT_TIMEOUT_MS: "10" }).status, 0);
});
