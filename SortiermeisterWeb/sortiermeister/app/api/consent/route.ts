/**
 * POST /api/consent: speichert, ob ein Spieler Fotos erlaubt oder ablehnt.
 * Nur POST ist von außen erreichbar. Die Liste aller Entscheidungen gibt es
 * absichtlich NICHT über die Website, nur intern (siehe README, Abschnitt Fotos).
 */
import { NextResponse, type NextRequest } from "next/server";
import { cleanName, createRateLimit } from "../../lib/rateLimit";
import { PHOTO_CONSENT_VERSION } from "../../lib/photoConsent";

const API_URL = process.env.API_URL || "http://localhost:8080";
const tooMany = createRateLimit(20);
const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: NextRequest) {
  if (tooMany(req)) return bad("Zu viele Anfragen, kurz warten", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return bad("Ungültige Daten");
  }
  const { name, given } = (body ?? {}) as Record<string, unknown>;
  const clean = cleanName(name);
  if (!clean) return bad("Name muss 1 bis 24 Zeichen haben");
  if (typeof given !== "boolean") return bad("Bitte zustimmen oder ablehnen");

  try {
    const res = await fetch(`${API_URL}/api/PhotoConsent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Version kommt vom Server, nicht vom Browser: so steht immer der echte angezeigte Text drin
      body: JSON.stringify({ name: clean, given, textVersion: PHOTO_CONSENT_VERSION }),
    });
    if (!res.ok) return bad("Konnte nicht gespeichert werden", 502);
    return NextResponse.json({ saved: true }, { status: 201 });
  } catch {
    return bad("Server nicht erreichbar", 502);
  }
}
