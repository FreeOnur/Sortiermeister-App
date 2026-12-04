import type { SortAlgorithm } from "./types";

/**
 * Bubble Sort: Geht immer wieder von links nach rechts und tauscht zwei
 * Nachbarn, wenn der linke größer ist. Die größte Zahl "blubbert" so nach rechts.
 * Jeder Vergleich ist ein Schritt (= eine Bot-Pause).
 */
export const bubbleSort: SortAlgorithm = function* (input) {
  const a = [...input];
  for (let i = 0; i < a.length; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - i - 1; j++) {
      yield { tiles: [...a], comparing: [j, j + 1] };
      if (a[j].value > a[j + 1].value) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
      }
    }
    if (!swapped) break; // schon sortiert: fertig
  }
  yield { tiles: [...a], comparing: null };
};
