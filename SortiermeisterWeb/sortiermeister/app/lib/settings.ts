/**
 * Einstellungen aus dem Admin-Panel (gespeichert in der RestAPI-Datenbank, Tabelle Settings).
 * Nur auf dem Server benutzen: die RestAPI ist nur im Docker-Netz erreichbar.
 *
 *  - botAlgorithms: welche Algorithmen der Bot haben darf, z. B. "bubble,quick"
 *  - dragDrop:      "on" / "off", ob man Balken im Spiel ziehen darf (aus = nur antippen)
 *  - botSpeeds:     Bot-Tempo pro Stufe in ms, z. B. "easy:800,medium:400,hard:150,superhard:90" ("standard" = Standard)
 *  - blockedNames:  gesperrte Namen als JSON-Liste, z. B. ["boss"] (kommen nicht in die Bestenliste)
 */
import { ALGORITHM_IDS, DEFAULT_BOT_ALGORITHMS, parseAlgorithmId, type AlgorithmId } from "../game/algorithms";
import { DIFFICULTIES, type DifficultyId } from "./difficulty";

const API_URL = process.env.API_URL || "http://localhost:8080";
const BOT_KEY = "botAlgorithms";
const DRAG_KEY = "dragDrop";
const SPEED_KEY = "botSpeeds";
const BLOCK_KEY = "blockedNames";

/** Namen vergleichen wie die RestAPI: Groß/klein und Leerzeichen am Rand egal */
export const nameKey = (name: string) => name.trim().toLowerCase();

/** Gespeicherte Sperrliste lesen; Kaputtes = leer */
export function parseBlockedNames(value: string | null | undefined): string[] {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? [...new Set(list.filter((v): v is string => typeof v === "string").map(nameKey))].filter(Boolean) : [];
  } catch {
    return [];
  }
}

export type BotSpeeds = Record<DifficultyId, number>;

/** Erlaubter Bereich fürs Bot-Tempo (ms pro Schritt) */
export const BOT_SPEED_MIN = 30;
export const BOT_SPEED_MAX = 3000;

/** Standard-Tempo aus lib/difficulty.ts */
export const DEFAULT_BOT_SPEEDS: BotSpeeds = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d.botStepMs])) as BotSpeeds;

/** "easy:650,hard:180" → alle vier Stufen; Fehlendes, Kaputtes oder außerhalb 30–3000 ms → Standard. */
export function parseBotSpeeds(value: string | null | undefined): BotSpeeds {
  const speeds = { ...DEFAULT_BOT_SPEEDS };
  for (const part of (value ?? "").split(",")) {
    const [id, raw] = part.split(":").map((v) => v.trim());
    const ms = Number(raw);
    if (id in speeds && Number.isInteger(ms) && ms >= BOT_SPEED_MIN && ms <= BOT_SPEED_MAX) speeds[id as DifficultyId] = ms;
  }
  return speeds;
}

export function formatBotSpeeds(speeds: BotSpeeds): string {
  return DIFFICULTIES.map((d) => `${d.id}:${speeds[d.id]}`).join(",");
}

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

/** Bot-Tempo pro Stufe. Bei Fehlern: Standard. */
export async function getBotSpeeds(): Promise<BotSpeeds> {
  return parseBotSpeeds(await readSetting(SPEED_KEY));
}

/** Zurück auf Standard: speichert nur "standard", damit spätere neue Standardwerte automatisch gelten. */
export async function resetBotSpeeds(): Promise<void> {
  await writeSetting(SPEED_KEY, "standard");
}

export async function saveBotSpeeds(speeds: BotSpeeds): Promise<void> {
  await writeSetting(SPEED_KEY, formatBotSpeeds(parseBotSpeeds(formatBotSpeeds(speeds))));
}

/** Gesperrte Namen (klein geschrieben). Bei Fehlern: leer. */
export async function getBlockedNames(): Promise<string[]> {
  return parseBlockedNames(await readSetting(BLOCK_KEY));
}

/** Speichern; die Liste darf höchstens 500 Zeichen lang sein (RestAPI), dann fliegen die ältesten raus. */
export async function saveBlockedNames(names: string[]): Promise<void> {
  let list = parseBlockedNames(JSON.stringify(names));
  while (JSON.stringify(list).length > 500) list = list.slice(1);
  await writeSetting(BLOCK_KEY, JSON.stringify(list));
}
