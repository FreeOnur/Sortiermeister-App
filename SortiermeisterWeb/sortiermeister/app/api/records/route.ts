/**
 * Einzige Tür von außen zur Bestenliste: GET /api/records und POST /api/records.
 *
 * Der Browser spricht NIE direkt mit der RestAPI. Die RestAPI ist im Docker-Netz
 * versteckt (kein offener Port), nur dieser Server darf mit ihr reden. Dadurch:
 *  - Löschen (DELETE) und alles andere der RestAPI ist von außen nicht erreichbar.
 *  - Jede Eingabe wird hier geprüft, bevor sie weitergeht (die RestAPI prüft nochmal).
 *  - Pro IP sind nur wenige Einträge pro Minute möglich (gegen Spam).
 * SQL-Injection ist ohnehin ausgeschlossen: die RestAPI nutzt Entity Framework,
 * das alle Werte als Parameter übergibt, nie als zusammengebauten SQL-Text.
 */
import { NextResponse, type NextRequest } from "next/server";
import { DIFFICULTIES } from "../../lib/difficulty";

const API_URL = process.env.API_URL || "http://localhost:8080";
const API_NAMES: readonly string[] = DIFFICULTIES.map((d) => d.api);

const NAME_MAX = 24;
const TIME_MIN_MS = 300; // schneller kann kein Mensch 8 Zahlen sortieren
const TIME_MAX_MS = 60 * 60 * 1000;

/** Einfaches Limit: max. 10 Einträge pro Minute und IP (Speicher reicht für einen Klassenserver). */
const POSTS_PER_MINUTE = 10;
const recentPosts = new Map<string, number[]>();

function tooManyPosts(ip: string): boolean {
  const now = Date.now();
  const list = (recentPosts.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  recentPosts.set(ip, list);
  if (recentPosts.size > 5000) recentPosts.clear(); // Speicher nicht volllaufen lassen
  return list.length > POSTS_PER_MINUTE;
}

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unbekannt";
}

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
  if (tooManyPosts(clientIp(req))) return bad("Zu viele Einträge, kurz warten", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return bad("Ungültige Daten");
  }
  const { name, time, difficulty } = (body ?? {}) as Record<string, unknown>;

  // Name: Text, 1 bis 24 Zeichen, keine Steuerzeichen
  const cleanName = typeof name === "string" ? name.replace(/[\u0000-\u001f\u007f]/g, "").trim() : "";
  if (!cleanName || cleanName.length > NAME_MAX) return bad(`Name muss 1 bis ${NAME_MAX} Zeichen haben`);
  if (typeof time !== "number" || !Number.isInteger(time) || time < TIME_MIN_MS || time > TIME_MAX_MS) {
    return bad("Ungültige Zeit");
  }
  if (typeof difficulty !== "string" || !API_NAMES.includes(difficulty)) return bad("Unbekannte Schwierigkeit");

  try {
    const res = await fetch(`${API_URL}/api/WinnerRecord`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Nur die geprüften Felder weitergeben, nichts anderes aus der Anfrage
      body: JSON.stringify({
        name: cleanName,
        time,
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
