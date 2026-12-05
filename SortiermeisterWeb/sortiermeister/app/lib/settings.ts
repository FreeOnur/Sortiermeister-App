/**
 * Einstellungen aus dem Admin-Panel (gespeichert in der RestAPI-Datenbank, Tabelle Settings).
 * Nur auf dem Server benutzen: die RestAPI ist nur im Docker-Netz erreichbar.
 *
 *  - botAlgorithms: welche Algorithmen der Bot haben darf, z. B. "bubble,quick"
 *  - dragDrop:      "on" / "off", ob man Balken im Spiel ziehen darf (aus = nur antippen)
 */
import { ALGORITHM_IDS, DEFAULT_BOT_ALGORITHMS, parseAlgorithmId, type AlgorithmId } from "../game/algorithms";

const API_URL = process.env.API_URL || "http://localhost:8080";
const BOT_KEY = "botAlgorithms";
const DRAG_KEY = "dragDrop";

/** Ziehen ist an, solange im Admin-Panel nichts anderes gespeichert ist. */
export const DEFAULT_DRAG_DROP = true;

/** "bubble,quick" → ["bubble", "quick"]. Unbekanntes fliegt raus, leer → Standard (nur Bubble). */
export function parseBotAlgorithms(value: string | null | undefined): AlgorithmId[] {
  const ids = (value ?? "").split(",").map((v) => parseAlgorithmId(v.trim())).filter((v): v is AlgorithmId => Boolean(v));
  const unique = ALGORITHM_IDS.filter((id) => ids.includes(id)); // feste Reihenfolge, keine Doppelten
  return unique.length ? unique : DEFAULT_BOT_ALGORITHMS;
}

/** "off" → aus, "on" → an, alles andere (nichts gespeichert, kaputt) → Standard (an). */
export function parseDragDrop(value: string | null | undefined): boolean {
  if (value === "off") return false;
  if (value === "on") return true;
  return DEFAULT_DRAG_DROP;
}

/** Wert einer Einstellung oder null (nicht gespeichert, RestAPI nicht erreichbar). */
async function readSetting(key: string): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/Setting/${key}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { value?: unknown };
    return typeof data.value === "string" ? data.value : null;
  } catch {
    return null;
  }
}

async function writeSetting(key: string, value: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/Setting/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) throw new Error(`RestAPI antwortet mit ${res.status}`);
}

/** Welche Algorithmen man auf der Startseite für den Bot wählen darf. Bei Fehlern: Standard. */
export async function getBotAlgorithms(): Promise<AlgorithmId[]> {
  return parseBotAlgorithms(await readSetting(BOT_KEY));
}

export async function saveBotAlgorithms(ids: AlgorithmId[]): Promise<void> {
  await writeSetting(BOT_KEY, parseBotAlgorithms(ids.join(",")).join(","));
}

/** Darf man im Spiel Balken ziehen? Bei Fehlern: Standard (ja). */
export async function getDragDrop(): Promise<boolean> {
  return parseDragDrop(await readSetting(DRAG_KEY));
}

export async function saveDragDrop(on: boolean): Promise<void> {
  await writeSetting(DRAG_KEY, on ? "on" : "off");
}
