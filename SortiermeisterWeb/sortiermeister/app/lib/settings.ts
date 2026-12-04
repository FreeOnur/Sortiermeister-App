/**
 * Einstellungen aus dem Admin-Panel (gespeichert in der RestAPI-Datenbank).
 * Nur auf dem Server benutzen: die RestAPI ist nur im Docker-Netz erreichbar.
 */
import { ALGORITHM_IDS, DEFAULT_BOT_ALGORITHMS, parseAlgorithmId, type AlgorithmId } from "../game/algorithms";

const API_URL = process.env.API_URL || "http://localhost:8080";
const BOT_KEY = "botAlgorithms";

/** "bubble,quick" → ["bubble", "quick"]. Unbekanntes fliegt raus, leer → Standard (nur Bubble). */
export function parseBotAlgorithms(value: string | null | undefined): AlgorithmId[] {
  const ids = (value ?? "").split(",").map((v) => parseAlgorithmId(v.trim())).filter((v): v is AlgorithmId => Boolean(v));
  const unique = ALGORITHM_IDS.filter((id) => ids.includes(id)); // feste Reihenfolge, keine Doppelten
  return unique.length ? unique : DEFAULT_BOT_ALGORITHMS;
}

/** Welche Algorithmen man auf der Startseite für den Bot wählen darf. Bei Fehlern: Standard. */
export async function getBotAlgorithms(): Promise<AlgorithmId[]> {
  try {
    const res = await fetch(`${API_URL}/api/Setting/${BOT_KEY}`, { cache: "no-store" });
    if (!res.ok) return DEFAULT_BOT_ALGORITHMS;
    const data = (await res.json()) as { value?: string };
    return parseBotAlgorithms(data.value);
  } catch {
    return DEFAULT_BOT_ALGORITHMS;
  }
}

export async function saveBotAlgorithms(ids: AlgorithmId[]): Promise<void> {
  const res = await fetch(`${API_URL}/api/Setting/${BOT_KEY}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value: parseBotAlgorithms(ids.join(",")).join(",") }),
  });
  if (!res.ok) throw new Error(`RestAPI antwortet mit ${res.status}`);
}
