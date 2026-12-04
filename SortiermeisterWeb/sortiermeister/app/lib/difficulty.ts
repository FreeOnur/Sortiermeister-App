/**
 * Die vier Schwierigkeitsstufen. EINZIGE Stelle, an der Namen und Bot-Tempo stehen:
 * Startseite, Spiel und Bestenliste lesen alle von hier.
 *
 * `botStepMs` = Pause des Bots zwischen zwei Vergleichen (kleiner = schneller Bot).
 * `api`       = Name, wie ihn die RestAPI erwartet (Enum `Difficulty` in C#).
 */
export const DIFFICULTIES = [
  { id: "easy", api: "Easy", label: "Easy", botStepMs: 1100, hint: "Zum Reinkommen" },
  { id: "medium", api: "Medium", label: "Medium", botStepMs: 700, hint: "Der Bot wird wach" },
  { id: "hard", api: "Hard", label: "Hard", botStepMs: 300, hint: "Kaum Zeit zum Denken" },
  { id: "superhard", api: "SuperHard", label: "Super Hard", botStepMs: 150, hint: "Nur mit Plan" },
] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];
export type DifficultyId = Difficulty["id"];
export type DifficultyApiName = Difficulty["api"];

export const DEFAULT_DIFFICULTY: DifficultyId = "medium";

export function getDifficulty(id: DifficultyId): Difficulty {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

/** Für Werte aus der URL oder dem Speicher: unbekannte Werte werden zu `undefined`. */
export function parseDifficultyId(value: string | null | undefined): DifficultyId | undefined {
  return DIFFICULTIES.find((d) => d.id === value)?.id;
}

export function difficultyFromApi(name: string | null | undefined): Difficulty | undefined {
  return DIFFICULTIES.find((d) => d.api === name);
}

/** "1100" → "1,1 s", "150" → "0,15 s" */
export function formatBotStep(ms: number): string {
  return `${(ms / 1000).toLocaleString("de-AT", { maximumFractionDigits: 2 })} s`;
}
