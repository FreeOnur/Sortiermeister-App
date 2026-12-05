import { fetchFromAPI } from "./client";
import type { DifficultyApiName } from "../difficulty";

/** So kommt ein Rekord von GET /api/WinnerRecord zurück. */
export type WinnerRecord = {
  id: number;
  name: string;
  /** .NET-TimeSpan als Text, z. B. "00:00:08.4210000" → mit parseTimeSpan() umrechnen */
  time: string;
  achievedAt: string;
  /** null bei alten Rekorden aus der Zeit vor den Kategorien */
  difficulty: DifficultyApiName | null;
};

/**
 * Nach einem Sieg eintragen. Mit Ticket und Zügen der Runde: Der Server spielt sie nach
 * und misst die Zeit selbst (Stufe steht im Ticket).
 */
export async function sendWinnerRecord(data: {
  name: string;
  timeMs: number;
  token: string;
  swaps: [number, number][];
  /** ms seit Start für jeden Tausch */
  at: number[];
}): Promise<WinnerRecord> {
  return fetchFromAPI<WinnerRecord>("/api/records", {
    method: "POST",
    body: JSON.stringify({ name: data.name, time: Math.round(data.timeMs), token: data.token, swaps: data.swaps, at: data.at }),
  });
}

/** Bestenliste, schnellste Zeit zuerst. Ohne `difficulty` alle Kategorien gemischt. */
export async function getTopRecords(options: {
  limit?: number;
  difficulty?: DifficultyApiName;
} = {}): Promise<WinnerRecord[]> {
  const params = new URLSearchParams({ limit: String(options.limit ?? 10) });
  if (options.difficulty) params.set("difficulty", options.difficulty);
  return fetchFromAPI<WinnerRecord[]>(`/api/records?${params}`, { cache: "no-store" });
}
