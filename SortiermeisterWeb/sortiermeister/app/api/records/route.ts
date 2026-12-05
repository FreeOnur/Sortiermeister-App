/**
 * Einzige Tür von außen zur Bestenliste: GET /api/records und POST /api/records.
 *
 * Der Browser spricht NIE direkt mit der RestAPI. Die RestAPI ist im Docker-Netz
 * versteckt (kein offener Port), nur dieser Server darf mit ihr reden. Dadurch:
 *  - Löschen (DELETE) und alles andere der RestAPI ist von außen nicht erreichbar.
 *  - Jede Eingabe wird hier geprüft, bevor sie weitergeht (die RestAPI prüft nochmal).
 *  - Pro IP sind nur wenige Einträge pro Minute möglich (gegen Spam).
 *  - Zeiten kann man nicht einfach erfinden: Jeder Eintrag braucht ein Ticket von POST /api/round,
 *    die Züge werden nachgespielt und die Zeit misst der Server (lib/roundToken.ts).
 * SQL-Injection ist ohnehin ausgeschlossen: die RestAPI nutzt Entity Framework,
 * das alle Werte als Parameter übergibt, nie als zusammengebauten SQL-Text.
 */
import { NextResponse, type NextRequest } from "next/server";
import { DIFFICULTIES } from "../../lib/difficulty";
import { cleanName, createRateLimit, NAME_MAX } from "../../lib/rateLimit";
import { checkWin, consumeRound, readRound } from "../../lib/roundToken";
import { getBlockedNames, nameKey } from "../../lib/settings";

const API_URL = process.env.API_URL || "http://localhost:8080";
const API_NAMES: readonly string[] = DIFFICULTIES.map((d) => d.api);


/** Max. 10 Einträge pro Minute und IP */
const tooManyPosts = createRateLimit(10);

const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function GET(req: NextRequest) {
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? 10);
  const difficulty = req.nextUrl.searchParams.get("difficulty");
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) return bad("limit muss 1 bis 50 sein");
  if (difficulty && !API_NAMES.includes(difficulty)) return bad("unbekannte Schwierigkeit");

  const params = new URLSearchParams({ limit: String(limit) });
  if (difficulty) params.set("difficulty", difficulty);
  try {
    const res = await fetch(`${API_URL}/api/WinnerRecord?${params}`, { cache: "no-store" });
    if (!res.ok) return bad("Bestenliste nicht verfügbar", 502);
    return NextResponse.json(await res.json(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return bad("Bestenliste nicht erreichbar", 502);
  }
}

export async function POST(req: NextRequest) {
  if (tooManyPosts(req)) return bad("Zu viele Einträge, kurz warten", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return bad("Ungültige Daten");
  }
  const { name, time, token, swaps, at } = (body ?? {}) as Record<string, unknown>;

  // Name: Text, 1 bis 24 Zeichen, keine Steuerzeichen
  const clean = cleanName(name);
  if (!clean) return bad(`Name muss 1 bis ${NAME_MAX} Zeichen haben`);

  // Im Admin-Panel gesperrte Namen kommen nicht in die Bestenliste
  if ((await getBlockedNames()).includes(nameKey(clean))) return bad("Dieser Name ist gesperrt", 403);

  // Ticket der Runde: echt, nicht abgelaufen, nur einmal benutzbar. Stufe kommt aus dem Ticket.
  const round = readRound(token);
  if (!round) return bad("Ungültige oder abgelaufene Runde", 403);
  const result = checkWin(round, swaps, time, Date.now(), at);
  // Protokoll für "docker logs" (ohne IP): wer, welche Stufe, wie schnell, wie viele Züge, angenommen?
  console.log(
    JSON.stringify({
      bestenliste: result.ok ? "ok" : result.reason,
      name: clean,
      stufe: round.d,
      ms: result.ok ? result.timeMs : time,
      zuege: Array.isArray(swaps) ? swaps.length : null,
    }),
  );
  if (!result.ok) return bad(result.reason, 403);
  if (!consumeRound(round)) return bad("Diese Runde ist schon eingetragen", 409);
  const difficulty = round.d;

  try {
    const res = await fetch(`${API_URL}/api/WinnerRecord`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Nur die geprüften Felder weitergeben, nichts anderes aus der Anfrage
      body: JSON.stringify({
        name: clean,
        time: result.timeMs,
        difficulty,
        achievedAt: new Date().toISOString().split("T")[0],
      }),
    });
    if (!res.ok) return bad("Konnte nicht gespeichert werden", 502);
    return NextResponse.json(await res.json(), { status: 201 });
  } catch {
    return bad("Bestenliste nicht erreichbar", 502);
  }
}
