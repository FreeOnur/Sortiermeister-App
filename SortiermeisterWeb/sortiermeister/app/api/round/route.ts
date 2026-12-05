/**
 * POST /api/round { difficulty }: neue Runde. Der Server würfelt die Zahlen und gibt ein
 * unterschriebenes Ticket zurück (siehe lib/roundToken.ts). Ohne Ticket kein Eintrag in die Bestenliste.
 */
import { NextResponse, type NextRequest } from "next/server";
import { DIFFICULTIES } from "../../lib/difficulty";
import { createRateLimit } from "../../lib/rateLimit";
import { createRound } from "../../lib/roundToken";

/** Eine Runde dauert mit Countdown mindestens ein paar Sekunden: 30 pro Minute reichen locker */
const tooMany = createRateLimit(30);

export async function POST(req: NextRequest) {
  if (tooMany(req)) return NextResponse.json({ error: "Zu viele Runden, kurz warten" }, { status: 429 });
  let difficulty: unknown;
  try {
    ({ difficulty } = (await req.json()) as { difficulty?: unknown });
  } catch {
    difficulty = undefined;
  }
  const d = DIFFICULTIES.find((x) => x.api === difficulty);
  if (!d) return NextResponse.json({ error: "Unbekannte Schwierigkeit" }, { status: 400 });
  return NextResponse.json(createRound(d.api), { headers: { "Cache-Control": "no-store" } });
}
