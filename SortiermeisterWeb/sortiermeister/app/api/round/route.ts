/**
 * POST /api/round { difficulty, algorithm }: neue Runde. Der Server würfelt die Zahlen und gibt ein
 * unterschriebenes Ticket zurück (siehe lib/roundToken.ts). Ohne Ticket kein Eintrag in die Bestenliste.
 * Das Bot-Tempo kommt aus dem Admin-Panel und geht mit zurück: Spiel und Server rechnen mit demselben Wert.
 */
import { NextResponse, type NextRequest } from "next/server";
import { DIFFICULTIES } from "../../lib/difficulty";
import { createRateLimit } from "../../lib/rateLimit";
import { createRound } from "../../lib/roundToken";
import { getBotAlgorithms, getBotSpeeds } from "../../lib/settings";
import { parseAlgorithmId } from "../../game/algorithms";

/** Eine echte Runde dauert mit Countdown mindestens ~6 s: 12 pro Minute reichen, Rosinenpicken wird teuer */
const tooMany = createRateLimit(12);

export async function POST(req: NextRequest) {
  if (tooMany(req)) return NextResponse.json({ error: "Zu viele Runden, kurz warten" }, { status: 429 });
  let body: { difficulty?: unknown; algorithm?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    // bleibt leer
  }
  const d = DIFFICULTIES.find((x) => x.api === body.difficulty);
  if (!d) return NextResponse.json({ error: "Unbekannte Schwierigkeit" }, { status: 400 });
  const [allowed, speeds] = await Promise.all([getBotAlgorithms(), getBotSpeeds()]);
  // Nur Algorithmen, die im Admin-Panel erlaubt sind; sonst der erste erlaubte
  const wanted = parseAlgorithmId(String(body.algorithm ?? ""));
  const algorithm = wanted && allowed.includes(wanted) ? wanted : allowed[0];
  const stepMs = speeds[d.id];
  return NextResponse.json({ ...createRound(d.api, algorithm, stepMs), algorithm, stepMs }, { headers: { "Cache-Control": "no-store" } });
}
