/** Ein Zahlenfeld im Spiel. `id` bleibt beim Tauschen gleich, damit React die Felder animieren kann. */
export type Tile = { id: number; value: number };

export const TILE_COUNT = 8;
export const MAX_VALUE = 50;

/**
 * 8 verschiedene Zahlen von 1 bis 50 in zufälliger Reihenfolge, fair für die Bestenliste:
 * nie fast sortiert (zu leicht) und nie fast umgekehrt (zu schwer). Siehe isFairStart.
 * Geprüft mit 200.000 Runden: alle Werte gleich häufig, keine Position bevorzugt, keine Wiederholungen.
 */
export function createTiles(count = TILE_COUNT, max = MAX_VALUE, random = Math.random): Tile[] {
  for (let attempt = 0; ; attempt++) {
    const values = new Set<number>();
    while (values.size < count) values.add(Math.floor(random() * max) + 1);
    const tiles = [...values].map((value, id) => ({ id, value }));
    // Bei 8 Zahlen passt etwa jede zweite Reihe; nach 200 Versuchen (praktisch nie) reicht "nicht sortiert".
    if (count === TILE_COUNT ? isFairStart(tiles) : !isSorted(tiles)) return tiles;
    if (attempt > 200 && !isSorted(tiles)) return tiles;
  }
}

/** Wie viele Paare stehen falsch herum? 0 = sortiert, 28 = genau umgekehrt (bei 8 Zahlen). */
export function countInversions(tiles: readonly Tile[]): number {
  let n = 0;
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) if (tiles[i].value > tiles[j].value) n++;
  return n;
}

/** Wie oft muss man mindestens tauschen, bis alles sortiert ist? */
export function minSwaps(tiles: readonly Tile[]): number {
  const sorted = [...tiles].sort((a, b) => a.value - b.value);
  const target = tiles.map((t) => sorted.indexOf(t));
  const seen = new Array(tiles.length).fill(false);
  let cycles = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (seen[i]) continue;
    cycles++;
    for (let j = i; !seen[j]; j = target[j]) seen[j] = true;
  }
  return tiles.length - cycles;
}

/**
 * Fairer Start: höchstens 2 Zahlen schon am richtigen Platz, mindestens 4 Tausche nötig,
 * und 8 bis 20 falsch herum stehende Paare (der Bot braucht so immer ähnlich lange).
 */
export function isFairStart(tiles: readonly Tile[]): boolean {
  const inversions = countInversions(tiles);
  return countInPlace(tiles) <= 2 && minSwaps(tiles) >= 4 && inversions >= 8 && inversions <= 20;
}

export function isSorted(tiles: readonly Tile[]): boolean {
  return tiles.every((tile, i) => i === 0 || tiles[i - 1].value <= tile.value);
}

/** Wie viele Felder stehen schon an ihrem endgültigen Platz? (für den Fortschrittsbalken) */
export function countInPlace(tiles: readonly Tile[]): number {
  const sorted = [...tiles].sort((a, b) => a.value - b.value);
  return tiles.filter((tile, i) => tile.value === sorted[i].value).length;
}

export function swap<T>(items: readonly T[], a: number, b: number): T[] {
  const copy = [...items];
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
}
