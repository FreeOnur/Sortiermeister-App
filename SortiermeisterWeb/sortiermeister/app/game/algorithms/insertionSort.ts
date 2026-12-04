import type { SortAlgorithm } from "./types";

/**
 * Insertion Sort: Nimmt eine Zahl nach der anderen und schiebt sie nach links,
 * bis links von ihr nur kleinere Zahlen stehen (wie Spielkarten in der Hand sortieren).
 * Jeder Vergleich ist ein Schritt (= eine Bot-Pause).
 */
export const insertionSort: SortAlgorithm = function* (input) {
  const a = [...input];
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0; j--) {
      yield { tiles: [...a], comparing: [j - 1, j] };
      if (a[j - 1].value <= a[j].value) break;
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
    }
  }
  yield { tiles: [...a], comparing: null };
};
