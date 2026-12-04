import type { NextRequest } from "next/server";

/**
 * Einfaches Limit pro IP und Minute (Speicher reicht für einen Klassenserver).
 * Jede Route bekommt ihren eigenen Zähler: createRateLimit(10).
 */
export function createRateLimit(perMinute: number) {
  const recent = new Map<string, number[]>();
  return function tooMany(req: NextRequest): boolean {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unbekannt";
    const now = Date.now();
    const list = (recent.get(ip) ?? []).filter((t) => now - t < 60_000);
    list.push(now);
    recent.set(ip, list);
    if (recent.size > 5000) recent.clear(); // Speicher nicht volllaufen lassen
    return list.length > perMinute;
  };
}

/** Name prüfen wie die RestAPI: 1 bis 24 Zeichen, keine Steuerzeichen. Gibt "" bei ungültig. */
export const NAME_MAX = 24;
export function cleanName(name: unknown): string {
  const clean = typeof name === "string" ? name.replace(/[\u0000-\u001f\u007f]/g, "").trim() : "";
  return clean.length > NAME_MAX ? "" : clean;
}
