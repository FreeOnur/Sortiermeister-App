import { describe, expect, it } from "vitest";
import { LEARN_ALGORITHMS, type LearnAlgorithmId } from "../app/algorithmen/learnSteps";
import { createTiles, isSorted } from "../app/lib/numbers";

const tiles = (...values: number[]) => values.map((value, id) => ({ id, value }));
const ids = Object.keys(LEARN_ALGORITHMS) as LearnAlgorithmId[];

describe("Algorithmen zum Ansehen und Üben", () => {
  for (const id of ids) {
    const { label, steps } = LEARN_ALGORITHMS[id];

    it(`${label} endet sortiert, alles blau, ohne Frage`, () => {
      for (let n = 0; n < 50; n++) {
        const all = steps(createTiles());
        const last = all.at(-1)!;
        expect(isSorted(last.tiles)).toBe(true);
        expect(last.comparing).toBeNull();
        expect(last.question).toBeNull();
        expect(last.settled).toHaveLength(8);
      }
    });

    it(`${label}: jede Frage passt zu dem, was danach wirklich passiert`, () => {
      const all = steps(tiles(31, 9, 44, 17, 3, 26, 50, 12));
      all.forEach((step, i) => {
        if (!step.question || id === "selection") return;
        // Bubble/Insertion: "Ja" heißt, im nächsten Schritt sind die zwei Felder getauscht
        const [a, b] = step.comparing!;
        const next = all[i + 1].tiles;
        const swapped = next[a].id === step.tiles[b].id && next[b].id === step.tiles[a].id;
        expect(swapped).toBe(step.question.answer);
      });
    });

    it(`${label} verändert die Eingabe nicht`, () => {
      const input = tiles(3, 1, 2);
      steps(input);
      expect(input.map((t) => t.value)).toEqual([3, 1, 2]);
    });
  }

  it("Selection Sort vergleicht bei 8 Zahlen immer genau 28 Mal", () => {
    const questions = LEARN_ALGORITHMS.selection.steps(tiles(1, 2, 3, 4, 5, 6, 7, 8)).filter((s) => s.question);
    expect(questions).toHaveLength(28);
  });

  it("Selection Sort fragt richtig nach der kleineren Zahl", () => {
    for (const step of LEARN_ALGORITHMS.selection.steps(tiles(5, 2, 8, 1))) {
      if (!step.question) continue;
      const [min, j] = step.comparing!;
      expect(step.question.answer).toBe(step.tiles[j].value < step.tiles[min].value);
    }
  });
});
