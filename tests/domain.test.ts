import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectionState,
  parseHistory,
  filterHistory,
  roofLabel,
  parseTerrasse,
} from "../src/app/core/models/terrasse";
test("La connexion dépend du signal, jamais de Firebase", () => {
  assert.equal(connectionState(0, 100000, 30000), "unknown");
  assert.equal(connectionState(undefined, 100000, 30000), "unknown");
  assert.equal(connectionState(90000, 100000, 30000), "online");
  assert.equal(connectionState(69999, 100000, 30000), "offline");
  assert.equal(connectionState(120000, 100000, 30000), "offline");
  assert.equal(connectionState(NaN, 100000, 30000), "unknown");
  assert.equal(connectionState(70000, 100000, 30000), "online");
});
test("Historique : entrée malformée ignorée, ordre décroissant, type inconnu normalisé", () => {
  const events = parseHistory({
    bad: null,
    zero: { timestamp: 0 },
    invalid: { timestamp: "abc" },
    old: { type: "toit_ouvert", timestamp: 10 },
    new: { type: "future", timestamp: 30, message: "Nouveau" },
    middle: { type: "pluie_detectee", timestamp: 20 },
  });
  assert.deepEqual(
    events.map((e) => e.id),
    ["new", "middle", "old"],
  );
  assert.equal(events[0].type, "systeme");
  assert.equal(events[1].message, "Pluie détectée");
  assert.deepEqual(parseHistory(null), []);
});
test("Filtre par journée locale, y compris minuit", () => {
  const timestamp = new Date(2026, 2, 29, 0, 0).getTime();
  const events = parseHistory({ a: { timestamp, type: "systeme" } });
  assert.equal(filterHistory(events, "2026-03-29").length, 1);
  assert.equal(filterHistory(events, "2026-03-28").length, 0);
  assert.equal(filterHistory(events, "").length, 1);
});
test("Les quatre états sont reconnus sans inventer de progression", () => {
  assert.equal(roofLabel("ferme"), "Toit fermé");
  assert.equal(roofLabel("ouvert"), "Toit ouvert");
  assert.equal(roofLabel("ouverture_en_cours"), "Ouverture en cours");
  assert.equal(roofLabel("fermeture_en_cours"), "Fermeture en cours");
  assert.equal(roofLabel("invalide"), "État inconnu");
});

test("Donnees RTDB malformees : aucun etat fabrique, signal invalide inconnu", () => {
  const parsed = parseTerrasse({
    capteurs: { pluieDetectee: "true", pluieValeur: Infinity },
    toit: { etat: 123 },
    connexion: { dernierSignal: -10 },
  });
  assert.deepEqual(parsed?.capteurs, {});
  assert.deepEqual(parsed?.toit, {});
  assert.equal(parsed?.connexion?.dernierSignal, 0);
  assert.equal(parseTerrasse(null), null);
  const valid = parseTerrasse({
    capteurs: { pluieDetectee: true, pluieValeur: 650 },
    toit: { etat: "ferme" },
    connexion: { dernierSignal: 123 },
  });
  assert.equal(valid?.capteurs?.pluieDetectee, true);
  assert.equal(valid?.capteurs?.pluieValeur, 650);
  assert.equal(valid?.toit?.etat, "ferme");
});
