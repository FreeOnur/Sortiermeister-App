/**
 * Fälschungssichere Runden für die Bestenliste (nur auf dem Server benutzen).
 *
 * Früher hat der Browser einfach "Name + Zeit" geschickt, und der Server hat es geglaubt.
 * Damit konnte jeder mit einem kleinen Befehl "1 Sekunde" eintragen. Jetzt:
 *
 *  1. Beim Rundenstart würfelt der SERVER die Zahlen und gibt sie mit einem Ticket (Token) heraus.
 *     Das Ticket ist mit einem geheimen Schlüssel unterschrieben (HMAC) und enthält Zahlen, Stufe
 *     und die Startzeit des Servers. Ändern = Unterschrift kaputt.
 *  2. Beim Sieg schickt der Browser das Ticket und alle Tausch-Züge.
 *     Der Server spielt die Züge nach: Am Ende muss alles sortiert sein.
 *  3. Die Zeit misst der Server selbst (Startzeit im Ticket bis jetzt). Der Browser kann sich
 *     höchstens um die Netzwerk-Verzögerung schneller machen (siehe LATENCY_ALLOWANCE_MS).
 *  4. Jedes Ticket gilt nur einmal und nur 30 Minuten.
 *  5. Pro Tausch braucht ein Mensch Zeit (zwei Mal tippen): unter MIN_REACTION_MS + MS_PER_SWAP pro Tausch = abgelehnt.
 *     Zu jedem Tausch schickt der Browser mit, wann er passiert ist (ms seit Start). Zu dicht
 *     hintereinander oder unpassend zur Gesamtzeit = abgelehnt.
 *     (Ganz verhindern lässt sich ein Skript, das menschlich langsam "tippt", nie. Es kommt aber
 *     nicht mehr an die Spitze, weil echte schnelle Spieler genauso schnell sind.)
 *  6. Algorithmus und Bot-Tempo stehen auch im Ticket: Der Server rechnet aus, wann der Bot fertig war.
 *     Wer langsamer war als der Bot, hat verloren und kommt nicht in die Bestenliste.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createTiles, isSorted, swap, TILE_COUNT, type Tile } from "./numbers";
import { DIFFICULTIES, type DifficultyApiName } from "./difficulty";
import { parseAlgorithmId, type AlgorithmId } from "../game/algorithms";
import { botFinishMs } from "../game/botTiming";

/** Countdown 3, 2, 1 vor dem Start (muss zu useSortRace passen) */
export const COUNTDOWN_MS = 3000;
/** So viel schneller als die Server-Messung darf die Zeit vom Browser sein (Hin- und Rückweg im Netz) */
export const LATENCY_ALLOWANCE_MS = 400;
/** Mindestens so lange braucht ein Mensch zum Hinschauen ... */
export const MIN_REACTION_MS = 400;
/** ... und so lange pro Tausch (zwei Balken antippen oder einen ziehen) */
export const MS_PER_SWAP = 200;
/** Erster Tausch frühestens nach ... */
export const MIN_FIRST_SWAP_MS = 250;
/** ... und zwei Tausche nie dichter als ... (zweimal tippen dauert) */
export const MIN_SWAP_GAP_MS = 100;
export const ROUND_MAX_AGE_MS = 30 * 60 * 1000;
export const MAX_SWAPS = 200;
/** Browser-Timer laufen etwas langsamer als gerechnet: so viel Spielraum beim Vergleich mit dem Bot */
export const BOT_TOLERANCE_MS = 250;

type Payload = { v: 2; n: string; t: number; d: DifficultyApiName; a: AlgorithmId; s: number; tiles: number[] };

// Auf globalThis, damit alle Routen im selben Server denselben Schlüssel und dieselbe Liste sehen.
// Schlüssel aus ROUND_SECRET (steht nur in der .env auf dem Server): dann überleben laufende Runden
// ein Update/Neustart. Fehlt er, gibt es bei jedem Start einen neuen (laufende Runden zählen dann nicht).
const fromEnv = process.env.ROUND_SECRET ?? "";
const store = globalThis as typeof globalThis & { __smRound?: { secret: Buffer; used: Map<string, number> } };
const state = (store.__smRound ??= {
  secret: fromEnv.length >= 32 ? Buffer.from(fromEnv) : randomBytes(32),
  used: new Map(),
});

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (data: string) => createHmac("sha256", state.secret).update(data).digest("base64url");

/** Neue Runde: Zahlen vom Server, dazu das unterschriebene Ticket. */
export function createRound(
  difficulty: DifficultyApiName,
  algorithm: AlgorithmId,
  stepMs: number,
  now = Date.now(),
): { token: string; tiles: Tile[] } {
  const tiles = createTiles();
  const payload: Payload = {
    v: 2,
    n: randomBytes(12).toString("base64url"),
    t: now,
    d: difficulty,
    a: algorithm,
    s: stepMs,
    tiles: tiles.map((t) => t.value),
  };
  const data = b64(JSON.stringify(payload));
  return { token: `${data}.${sign(data)}`, tiles };
}

/** Ticket prüfen (Unterschrift, Alter, Inhalt). Gibt den Inhalt oder null. Verbraucht es NICHT. */
export function readRound(token: unknown, now = Date.now()): Payload | null {
  if (typeof token !== "string" || token.length > 1000) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(mac);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let p: Payload;
  try {
    p = JSON.parse(Buffer.from(data, "base64url").toString());
  } catch {
    return null;
  }
  if (p?.v !== 2 || typeof p.t !== "number" || !parseAlgorithmId(p.a) || typeof p.s !== "number" || now - p.t > ROUND_MAX_AGE_MS || now < p.t) return null;
  if (!DIFFICULTIES.some((d) => d.api === p.d) || !Array.isArray(p.tiles) || p.tiles.length !== TILE_COUNT) return null;
  return p;
}

/** Ticket als benutzt markieren. false = wurde schon benutzt. */
export function consumeRound(p: Payload, now = Date.now()): boolean {
  for (const [n, t] of state.used) if (now - t > ROUND_MAX_AGE_MS) state.used.delete(n); // Alte vergessen
  if (state.used.has(p.n)) return false;
  state.used.set(p.n, p.t);
  return true;
}

export type CheckResult = { ok: true; timeMs: number } | { ok: false; reason: string };

/**
 * Sieg prüfen: Züge nachspielen, Zeit vom Server messen.
 * clientTimeMs = was die Stoppuhr im Browser gezeigt hat (meist ein paar ms genauer als der Server).
 */
export function checkWin(p: Payload, swaps: unknown, clientTimeMs: unknown, now = Date.now(), at?: unknown): CheckResult {
  if (!Array.isArray(swaps) || swaps.length === 0 || swaps.length > MAX_SWAPS) return { ok: false, reason: "Ungültige Züge" };
  let tiles: Tile[] = p.tiles.map((value, id) => ({ id, value }));
  for (const s of swaps) {
    if (!Array.isArray(s) || s.length !== 2) return { ok: false, reason: "Ungültige Züge" };
    const [a, b] = s;
    if (![a, b].every((i) => Number.isInteger(i) && i >= 0 && i < TILE_COUNT) || a === b) return { ok: false, reason: "Ungültige Züge" };
    tiles = swap(tiles, a, b);
  }
  if (!isSorted(tiles)) return { ok: false, reason: "Nicht sortiert" };

  const serverMs = now - p.t - COUNTDOWN_MS;
  const client = typeof clientTimeMs === "number" && Number.isFinite(clientTimeMs) ? clientTimeMs : serverMs;
  // Nie schneller als Server-Messung minus Netzwerk, nie langsamer als die Server-Messung
  const timeMs = Math.round(Math.min(serverMs, Math.max(client, serverMs - LATENCY_ALLOWANCE_MS)));
  if (timeMs < MIN_REACTION_MS + swaps.length * MS_PER_SWAP) return { ok: false, reason: "Zu schnell für einen Menschen" };
  // Zeitpunkte der Tausche: aufsteigend, nicht zu dicht, passend zur Gesamtzeit
  if (!Array.isArray(at) || at.length !== swaps.length) return { ok: false, reason: "Ungültige Züge" };
  let last = 0;
  for (let k = 0; k < at.length; k++) {
    const t = at[k];
    if (typeof t !== "number" || !Number.isFinite(t)) return { ok: false, reason: "Ungültige Züge" };
    if (k === 0 ? t < MIN_FIRST_SWAP_MS : t - last < MIN_SWAP_GAP_MS) return { ok: false, reason: "Zu schnell für einen Menschen" };
    last = t;
  }
  if (last > timeMs + 100 || last < timeMs - 2000) return { ok: false, reason: "Zeiten passen nicht zusammen" };
  const bot = botFinishMs(p.a, p.tiles.map((value, id) => ({ id, value })), p.s);
  if (timeMs > bot + BOT_TOLERANCE_MS) return { ok: false, reason: "Der Bot war schneller" };
  return { ok: true, timeMs };
}
