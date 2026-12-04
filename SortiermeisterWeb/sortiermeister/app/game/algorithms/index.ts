import { bubbleSort } from "./bubbleSort";
import { insertionSort } from "./insertionSort";
import type { SortAlgorithm } from "./types";
import { LEARN_ALGORITHMS, type LearnAlgorithmId } from "../../algorithmen/learnSteps";

/** Die Schritte aus dem Bereich "Algorithmen" als Bot verwenden (ein Schritt = eine Bot-Pause). */
const fromLearn = (id: LearnAlgorithmId): SortAlgorithm =>
  function* (tiles) {
    for (const step of LEARN_ALGORITHMS[id].steps(tiles)) yield { tiles: step.tiles, comparing: step.comparing };
  };

/**
 * Alle Algorithmen, die der Bot kann. Welche man auf der Startseite wählen darf,
 * stellt man im Admin-Panel ein (Standard: nur Bubble Sort).
 */
export const ALGORITHMS = {
  bubble: { label: "Bubble Sort", run: bubbleSort },
  insertion: { label: "Insertion Sort", run: insertionSort },
  selection: { label: "Selection Sort", run: fromLearn("selection") },
  quick: { label: "Quick Sort", run: fromLearn("quick") },
  merge: { label: "Merge Sort", run: fromLearn("merge") },
  heap: { label: "Heap Sort", run: fromLearn("heap") },
} satisfies Record<string, { label: string; run: SortAlgorithm }>;

export type AlgorithmId = keyof typeof ALGORITHMS;
export const ALGORITHM_IDS = Object.keys(ALGORITHMS) as AlgorithmId[];
export const DEFAULT_BOT_ALGORITHMS: AlgorithmId[] = ["bubble"];

export function parseAlgorithmId(value: string | null | undefined): AlgorithmId | undefined {
  return value && value in ALGORITHMS ? (value as AlgorithmId) : undefined;
}
