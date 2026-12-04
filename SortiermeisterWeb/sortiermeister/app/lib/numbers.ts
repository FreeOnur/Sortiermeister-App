/** Ein Zahlenfeld im Spiel. `id` bleibt beim Tauschen gleich, damit React die Felder animieren kann. */
export type Tile = { id: number; value: number };

export const TILE_COUNT = 8;
export const MAX_VALUE = 50;

/** 8 verschiedene Zahlen von 1 bis 50, nie schon fertig sortiert. */
export function createTiles(count = TILE_COUNT, max = MAX_VALUE, random = Math.random): Tile[] {
  const values = new Set<number>();
  while (values.size < count) values.add(Math.floor(random() * max) + 1);
  const tiles = [...values].map((value, id) => ({ id, value }));
  if (isSorted(tiles)) [tiles[0], tiles[1]] = [tiles[1], tiles[0]];
  return tiles;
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
