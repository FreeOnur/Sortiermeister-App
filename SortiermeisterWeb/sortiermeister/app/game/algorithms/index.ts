import { bubbleSort } from "./bubbleSort";
import { insertionSort } from "./insertionSort";
import type { SortAlgorithm } from "./types";

/** Alle Algorithmen, die der Bot kann. Neuer Algorithmus = neue Datei + Eintrag hier. */
export const ALGORITHMS = {
  bubble: { label: "Bubble Sort", run: bubbleSort },
  insertion: { label: "Insertion Sort", run: insertionSort },
} satisfies Record<string, { label: string; run: SortAlgorithm }>;

export type AlgorithmId = keyof typeof ALGORITHMS;

export function parseAlgorithmId(value: string | null | undefined): AlgorithmId | undefined {
  return value && value in ALGORITHMS ? (value as AlgorithmId) : undefined;
}
