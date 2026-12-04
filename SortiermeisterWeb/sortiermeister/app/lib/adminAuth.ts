/**
 * Anmeldung für die Seite /zustimmungen (nur lesen, nichts ändern).
 *
 * Das Passwort kommt NUR aus der Umgebungsvariable ADMIN_PASSWORD (auf dem Server
 * in der .env als SORTIERMEISTER_ADMIN_PASSWORD, nie im Repo). Ist sie leer, ist die Seite aus.
 * Nach dem Anmelden gibt es ein signiertes Cookie, 8 Stunden gültig.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "sm_admin";
const VALID_MS = 8 * 60 * 60 * 1000;

const password = () => process.env.ADMIN_PASSWORD ?? "";
export const adminEnabled = () => password().length >= 8;

const secret = () => createHash("sha256").update(`sortiermeister-admin:${password()}`).digest();
const sign = (expires: string) => createHmac("sha256", secret()).update(expires).digest("hex");

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkPassword(input: unknown): boolean {
  return adminEnabled() && typeof input === "string" && safeEqual(input, password());
}

export function createToken(): { value: string; maxAge: number } {
  const expires = String(Date.now() + VALID_MS);
  return { value: `${expires}.${sign(expires)}`, maxAge: VALID_MS / 1000 };
}

export function verifyToken(token: string | undefined): boolean {
  if (!adminEnabled() || !token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(expires));
}

/** Cookie-Einstellungen: nur der Server liest es, nur von dieser Seite aus gesendet. */
export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "strict" as const,
  path: "/",
  maxAge,
});

export type ConsentEntry = { id: number; name: string; given: boolean; decidedAt: string; textVersion: string };

/** Alle Entscheidungen von der RestAPI (nur im Docker-Netz erreichbar), neueste zuerst. */
export async function fetchConsents(): Promise<ConsentEntry[]> {
  const res = await fetch(`${process.env.API_URL || "http://localhost:8080"}/api/PhotoConsent`, { cache: "no-store" });
  if (!res.ok) throw new Error(`RestAPI antwortet mit ${res.status}`);
  return res.json();
}

/** Pro Name (Groß-/Kleinschreibung egal) die neueste Entscheidung plus wie oft entschieden wurde. */
export function latestPerName(entries: ConsentEntry[]) {
  const byName = new Map<string, { latest: ConsentEntry; count: number }>();
  for (const e of [...entries].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt))) {
    const key = e.name.trim().toLocaleLowerCase("de");
    const found = byName.get(key);
    if (found) found.count++;
    else byName.set(key, { latest: e, count: 1 });
  }
  return [...byName.values()].sort((a, b) => a.latest.name.localeCompare(b.latest.name, "de"));
}

/** Zeitpunkt aus der RestAPI (UTC, ohne "Z", bis zu 7 Nachkommastellen) als Wiener Zeit. */
export function formatWhen(utc: string): string {
  const iso = utc.replace(/(\.\d{3})\d+/, "$1").replace(/(Z|[+-]\d\d:\d\d)?$/, (m) => m || "Z");
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? utc
    : date.toLocaleString("de-AT", { timeZone: "Europe/Vienna", dateStyle: "short", timeStyle: "short" });
}
