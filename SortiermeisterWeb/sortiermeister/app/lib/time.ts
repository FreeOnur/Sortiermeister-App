/**
 * Zeit-Hilfen. Das Spiel misst in Millisekunden, die API liefert Zeiten
 * als .NET-TimeSpan-Text zurück ("00:01:05.4210000").
 */

/** 8421 → "8,421 s", 65421 → "1:05,421" */
export function formatDuration(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const millis = String(safe % 1000).padStart(3, "0");
  if (minutes === 0) return `${seconds},${millis} s`;
  return `${minutes}:${String(seconds).padStart(2, "0")},${millis}`;
}

/**
 * "00:01:05.4210000" → 65421. Auch "1.02:03:04.5" (mit Tagen) wird verstanden.
 * Gibt NaN zurück, wenn der Text kein TimeSpan ist.
 */
export function parseTimeSpan(value: string): number {
  const match = /^(?:(\d+)\.)?(\d+):(\d{2}):(\d{2})(?:\.(\d+))?$/.exec(value.trim());
  if (!match) return NaN;
  const [, days = "0", h, m, s, fraction = "0"] = match;
  const millis = Number(`0.${fraction}`) * 1000;
  return ((Number(days) * 24 + Number(h)) * 60 + Number(m)) * 60000 + Number(s) * 1000 + Math.round(millis);
}
