import type { Tile } from "@/app/lib/numbers";

/**
 * Ein Schritt des Bots: so sieht die Reihe gerade aus, und diese zwei Felder
 * vergleicht/tauscht er gerade (werden im Spiel hervorgehoben).
 */
export type SortStep = {
  tiles: Tile[];
  comparing: [number, number] | null;
};

/** Ein Sortieralgorithmus liefert Schritt für Schritt, statt alles auf einmal zu sortieren. */
export type SortAlgorithm = (tiles: readonly Tile[]) => Generator<SortStep>;
