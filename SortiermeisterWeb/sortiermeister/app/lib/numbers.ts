/** Ein Zahlenfeld im Spiel. `id` bleibt beim Tauschen gleich, damit React die Felder animieren kann. */
export type Tile = { id: number; value: number };

export const TILE_COUNT = 8;
export const MAX_VALUE = 99;

/**
 * Zufallszahl 0 ≤ x < 1 aus dem kryptografischen Zufall (Browser und Node).
 * Gleichmäßiger und unvorhersehbarer als Math.random.
 */
export function secureRandom(): number {
  const c = globalThis.crypto;
  if (!c?.getRandomValues) return Math.random();
  const buf = new Uint32Array(1);
  c.getRandomValues(buf);
  return buf[0] / 2 ** 32;
}

/**
 * 8 verschiedene Zahlen von 1 bis 99 in zufälliger Reihenfolge, fair für die Bestenliste:
 * nie fast sortiert (zu leicht) und nie fast umgekehrt (zu schwer). Siehe isFairStart.
 * Geprüft mit vielen tausend Runden: alle Werte gleich häufig, keine Position bevorzugt, keine Wiederholungen.
 */
export function createTiles(count = TILE_COUNT, max = MAX_VALUE, random = secureRandom): Tile[] {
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

/** Längstes Stück, das schon aufsteigend nebeneinander steht (z. B. 3, 8, 15, 40 = 4) */
export function longestRun(tiles: readonly Tile[]): number {
  let best = tiles.length ? 1 : 0;
  let run = 1;
  for (let i = 1; i < tiles.length; i++) {
    run = tiles[i - 1].value < tiles[i].value ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * Fairer Start: höchstens 2 Zahlen schon am richtigen Platz, mindestens 4 Tausche nötig,
 * 7 bis 21 falsch herum stehende Paare (der Bot braucht so ähnlich lange) und
 * kein langes schon sortiertes Stück (höchstens 4 aufsteigend nebeneinander, sieht sonst "halb fertig" aus).
 */
export function isFairStart(tiles: readonly Tile[]): boolean {
  const inversions = countInversions(tiles);
  return (
    countInPlace(tiles) <= 2 && minSwaps(tiles) >= 4 && inversions >= 7 && inversions <= 21 && longestRun(tiles) <= 4
  );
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
