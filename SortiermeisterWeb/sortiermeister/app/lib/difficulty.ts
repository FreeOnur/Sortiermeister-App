/**
 * Die drei Schwierigkeitsstufen. EINZIGE Stelle, an der Namen und Bot-Tempo stehen:
 * Startseite, Spiel und Bestenliste lesen alle von hier.
 *
 * `botStepMs` = Pause des Bots zwischen zwei Vergleichen (kleiner = schneller Bot).
 * `api`       = Name, wie ihn die RestAPI erwartet (Enum `Difficulty` in C#).
 *
 * Früher gab es noch "Super Hard". Das ist jetzt Hard (gleiches Tempo). Alte Super-Hard-Zeiten
 * bleiben in der Datenbank und zählen in der Bestenliste als Hard (siehe LEGACY unten und RestAPI).
 */
export const DIFFICULTIES = [
  { id: "easy", api: "Easy", label: "Easy", botStepMs: 800, hint: "Zum Reinkommen" },
  { id: "medium", api: "Medium", label: "Medium", botStepMs: 400, hint: "Der Bot wird wach" },
  { id: "hard", api: "Hard", label: "Hard", botStepMs: 90, hint: "Nur mit Plan" },
] as const;

/** Alte Namen von "Super Hard" → heute Hard */
const LEGACY_IDS: Record<string, string> = { superhard: "hard" };
const LEGACY_API: Record<string, string> = { SuperHard: "Hard" };

export type Difficulty = (typeof DIFFICULTIES)[number];
export type DifficultyId = Difficulty["id"];
export type DifficultyApiName = Difficulty["api"];

export const DEFAULT_DIFFICULTY: DifficultyId = "medium";

export function getDifficulty(id: DifficultyId): Difficulty {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

/** Für Werte aus der URL oder dem Speicher: unbekannte Werte werden zu `undefined`. */
export function parseDifficultyId(value: string | null | undefined): DifficultyId | undefined {
  const id = value && (LEGACY_IDS[value] ?? value);
  return DIFFICULTIES.find((d) => d.id === id)?.id;
}

export function difficultyFromApi(name: string | null | undefined): Difficulty | undefined {
  const api = name && (LEGACY_API[name] ?? name);
  return DIFFICULTIES.find((d) => d.api === api);
}

/** "800" → "0,8 s", "90" → "0,09 s" */
export function formatBotStep(ms: number): string {
  return `${(ms / 1000).toLocaleString("de-AT", { maximumFractionDigits: 2 })} s`;
}
