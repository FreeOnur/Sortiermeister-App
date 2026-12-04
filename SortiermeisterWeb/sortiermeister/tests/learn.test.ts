import { describe, expect, it } from "vitest";
import { LEARN_ALGORITHMS, type LearnAlgorithmId } from "../app/algorithmen/learnSteps";
import { createTiles, isSorted } from "../app/lib/numbers";

const tiles = (...values: number[]) => values.map((value, id) => ({ id, value }));
const ids = Object.keys(LEARN_ALGORITHMS) as LearnAlgorithmId[];
const sample = () => tiles(31, 9, 44, 17, 3, 26, 50, 12);

describe("Algorithmen zum Ansehen und Üben", () => {
  it("hat die bekannten Verfahren", () => {
    expect(ids).toEqual(["bubble", "insertion", "selection", "quick", "merge", "heap"]);
  });

  for (const id of ids) {
    const { label, steps } = LEARN_ALGORITHMS[id];

    it(`${label} endet sortiert, alles fertig, ohne Frage`, () => {
      for (let n = 0; n < 100; n++) {
        const all = steps(createTiles());
        const last = all.at(-1)!;
        expect(isSorted(last.tiles)).toBe(true);
        expect(last.comparing).toBeNull();
        expect(last.question).toBeNull();
        expect(last.settled).toHaveLength(8);
      }
    });

    it(`${label}: jeder Schritt ist eine Umordnung derselben Zahlen`, () => {
      const values = sample().map((t) => t.value).sort((a, b) => a - b);
      for (const step of steps(sample())) {
        expect(step.tiles.map((t) => t.value).sort((a, b) => a - b)).toEqual(values);
      }
    });

    it(`${label}: "fertig" markierte Felder stehen schon am endgültigen Platz`, () => {
      const final = steps(sample()).at(-1)!.tiles;
      for (const step of steps(sample())) {
        for (const i of step.settled) expect(step.tiles[i].value).toBe(final[i].value);
      }
    });

    it(`${label} verändert die Eingabe nicht`, () => {
      const input = tiles(3, 1, 2);
      steps(input);
      expect(input.map((t) => t.value)).toEqual([3, 1, 2]);
    });
  }

  for (const id of ["bubble", "insertion"] as const) {
    it(`${LEARN_ALGORITHMS[id].label}: "Tauschen" heißt, danach sind die zwei Felder getauscht`, () => {
      const all = LEARN_ALGORITHMS[id].steps(sample());
      all.forEach((step, i) => {
        if (!step.question) return;
        const [a, b] = step.comparing!;
        const next = all[i + 1].tiles;
        const swapped = next[a].id === step.tiles[b].id && next[b].id === step.tiles[a].id;
        expect(swapped).toBe(step.question.answer);
      });
    });
  }

  it("Selection Sort vergleicht bei 8 Zahlen immer genau 28 Mal", () => {
    const questions = LEARN_ALGORITHMS.selection.steps(tiles(1, 2, 3, 4, 5, 6, 7, 8)).filter((s) => s.question);
    expect(questions).toHaveLength(28);
  });

  it("Merge Sort: richtige Antwort ist immer die kleinere Zahl", () => {
    for (const step of LEARN_ALGORITHMS.merge.steps(sample())) {
      if (!step.question) continue;
      const [l, r] = [Number(step.question.yes), Number(step.question.no)];
      expect(step.question.answer).toBe(l <= r);
    }
  });

  it("Quick Sort: Frage ist immer 'kleiner als das Pivot'", () => {
    for (const step of LEARN_ALGORITHMS.quick.steps(sample())) {
      if (!step.question) continue;
      const [j, pivot] = step.comparing!;
      expect(step.question.answer).toBe(step.tiles[j].value < step.tiles[pivot].value);
    }
  });
});
