/**
 * Wann ist der Bot fertig? Gleiche Regel für Spiel (useSortRace) und Server (lib/roundToken.ts):
 * Der Bot hat gewonnen, sobald seine Balken sortiert DASTEHEN. Er muss nicht erst noch
 * fertig vergleichen (Bubble Sort prüft sonst noch eine ganze Runde, obwohl alles schon passt).
 *
 * Schritt 0 kommt sofort beim Start, jeder weitere nach `stepMs`.
 */
import { isSorted, type Tile } from "../lib/numbers";
import { ALGORITHMS, type AlgorithmId } from "./algorithms";

/** Der wievielte Schritt zeigt die Balken zum ersten Mal sortiert? */
export function botFinishStep(algorithm: AlgorithmId, tiles: Tile[]): number {
  let i = 0;
  for (const step of ALGORITHMS[algorithm].run(tiles)) {
    if (step.comparing === null || isSorted(step.tiles)) return i;
    i++;
  }
  return i;
}

/** Nach so vielen ms ist der Bot fertig. */
export function botFinishMs(algorithm: AlgorithmId, tiles: Tile[], stepMs: number): number {
  return botFinishStep(algorithm, tiles) * stepMs;
}
