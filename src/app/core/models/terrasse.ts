export type RoofState =
  "ouvert" | "ferme" | "ouverture_en_cours" | "fermeture_en_cours";
export type EventType =
  | "pluie_detectee"
  | "fin_pluie"
  | "ouverture_en_cours"
  | "toit_ouvert"
  | "fermeture_en_cours"
  | "toit_ferme"
  | "systeme";
export interface Terrasse {
  capteurs?: { pluieValeur?: number; pluieDetectee?: boolean };
  toit?: { etat?: RoofState };
  connexion?: { dernierSignal?: number };
  historique?: Record<string, unknown>;
}
export interface HistoryEvent {
  id: string;
  type: EventType;
  message: string;
  timestamp: number;
}
export const roofLabels: Record<RoofState, string> = {
  ouvert: "Toit ouvert",
  ferme: "Toit fermé",
  ouverture_en_cours: "Ouverture en cours",
  fermeture_en_cours: "Fermeture en cours",
};
export const eventLabels: Record<EventType, string> = {
  pluie_detectee: "Pluie détectée",
  fin_pluie: "Fin de pluie",
  ouverture_en_cours: "Ouverture en cours",
  toit_ouvert: "Toit ouvert",
  fermeture_en_cours: "Fermeture en cours",
  toit_ferme: "Toit fermé",
  systeme: "Événement système",
};
export function connectionState(
  last: unknown,
  now: number,
  timeout: number,
): "unknown" | "online" | "offline" {
  return typeof last !== "number" || !Number.isFinite(last) || last <= 0
    ? "unknown"
    : now - last >= 0 && now - last <= timeout
      ? "online"
      : "offline";
}
export function parseHistory(value: unknown): HistoryEvent[] {
  if (!value || typeof value !== "object") return [];
  return Object.entries(value)
    .flatMap(([id, raw]) => {
      if (!raw || typeof raw !== "object") return [];
      const e = raw as Record<string, unknown>;
      const timestamp = e["timestamp"];
      if (
        typeof timestamp !== "number" ||
        !Number.isFinite(timestamp) ||
        timestamp <= 0
      )
        return [];
      const type =
        typeof e["type"] === "string" && Object.hasOwn(eventLabels, e["type"])
          ? (e["type"] as EventType)
          : "systeme";
      return [
        {
          id,
          type,
          timestamp,
          message:
            typeof e["message"] === "string" && e["message"].trim()
              ? e["message"]
              : eventLabels[type],
        },
      ];
    })
    .sort((a, b) => b.timestamp - a.timestamp || b.id.localeCompare(a.id));
}
export function filterHistory(
  events: HistoryEvent[],
  date: string,
): HistoryEvent[] {
  if (!date) return events;
  return events.filter((e) => {
    const d = new Date(e.timestamp);
    return (
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` ===
      date
    );
  });
}
export function roofLabel(state: unknown): string {
  return typeof state === "string" && Object.hasOwn(roofLabels, state)
    ? roofLabels[state as RoofState]
    : "État inconnu";
}

/** Normalize untrusted RTDB values before binding them to the dashboard. */
export function parseTerrasse(value: unknown): Terrasse | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const object = (v: unknown): Record<string, unknown> =>
    v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const sensors = object(raw["capteurs"]),
    roof = object(raw["toit"]),
    connection = object(raw["connexion"]);
  const state = roof["etat"],
    last = connection["dernierSignal"],
    number = sensors["pluieValeur"];
  return {
    capteurs: {
      ...(typeof number === "number" && Number.isFinite(number)
        ? { pluieValeur: number }
        : {}),
      ...(typeof sensors["pluieDetectee"] === "boolean"
        ? { pluieDetectee: sensors["pluieDetectee"] }
        : {}),
    },
    toit:
      typeof state === "string" && Object.hasOwn(roofLabels, state)
        ? { etat: state as RoofState }
        : {},
    connexion: {
      dernierSignal:
        typeof last === "number" && Number.isFinite(last) && last > 0
          ? last
          : 0,
    },
    historique: object(raw["historique"]),
  };
}
