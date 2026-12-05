import { describe, expect, it } from "vitest";
import { bubbleSort } from "../app/game/algorithms/bubbleSort";
import { insertionSort } from "../app/game/algorithms/insertionSort";
import { countInPlace, countInversions, createTiles, isFairStart, isSorted, longestRun, MAX_VALUE, minSwaps, swap, TILE_COUNT } from "../app/lib/numbers";
import { formatDuration, parseTimeSpan } from "../app/lib/time";
import { DIFFICULTIES, difficultyFromApi, parseDifficultyId } from "../app/lib/difficulty";

const tiles = (...values: number[]) => values.map((value, id) => ({ id, value }));

describe("Sortieralgorithmen", () => {
  for (const [name, algorithm] of [["Bubble", bubbleSort], ["Insertion", insertionSort]] as const) {
    it(`${name} Sort endet sortiert und markiert immer zwei Nachbarn`, () => {
      const steps = [...algorithm(tiles(31, 9, 44, 17, 3, 26, 50, 12))];
      const last = steps.at(-1)!;
      expect(last.comparing).toBeNull();
      expect(last.tiles.map((t) => t.value)).toEqual([3, 9, 12, 17, 26, 31, 44, 50]);
      for (const step of steps.slice(0, -1)) {
        const [a, b] = step.comparing!;
        expect(b - a).toBe(1);
      }
    });

    it(`${name} Sort verändert die Eingabe nicht`, () => {
      const input = tiles(3, 1, 2);
      Array.from(algorithm(input)); // alle Schritte durchlaufen
      expect(input.map((t) => t.value)).toEqual([3, 1, 2]);
    });
  }

  it("Bubble Sort hört bei einer sortierten Reihe früh auf", () => {
    expect([...bubbleSort(tiles(1, 2, 3, 4))].length).toBe(4); // 3 Vergleiche + Endzustand
  });
});

describe("Zahlen", () => {
  it("erzeugt 8 verschiedene Zahlen von 1 bis 99, nie schon sortiert", () => {
    for (let i = 0; i < 200; i++) {
      const t = createTiles();
      const values = t.map((x) => x.value);
      expect(new Set(values).size).toBe(TILE_COUNT);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...values)).toBeLessThanOrEqual(MAX_VALUE);
      expect(longestRun(t)).toBeLessThanOrEqual(4);
      expect(isSorted(t)).toBe(false);
    }
  });

  it("jede Runde ist fair: nicht fast sortiert, nicht fast umgekehrt", () => {
    for (let i = 0; i < 2000; i++) {
      const t = createTiles();
      expect(isFairStart(t)).toBe(true);
      expect(countInPlace(t)).toBeLessThanOrEqual(2);
      expect(minSwaps(t)).toBeGreaterThanOrEqual(4);
    }
  });

  it("ist wirklich zufällig: alle Werte kommen vor, keine Position bevorzugt, keine Wiederholung", () => {
    const N = 20000;
    const counts = new Array(MAX_VALUE + 1).fill(0);
    const posSum = new Array(TILE_COUNT).fill(0);
    const seen = new Set<string>();
    for (let i = 0; i < N; i++) {
      const t = createTiles();
      seen.add(t.map((x) => x.value).join());
      t.forEach((x, p) => {
        counts[x.value]++;
        posSum[p] += x.value;
      });
    }
    const expected = (N * TILE_COUNT) / MAX_VALUE;
    for (let v = 1; v <= MAX_VALUE; v++) expect(Math.abs(counts[v] - expected) / expected).toBeLessThan(0.08);
    // Mittelwert pro Position nahe 50; leichte Abweichung ist durch die Fairness-Regel gewollt
    for (const sum of posSum) expect(Math.abs(sum / N - (MAX_VALUE + 1) / 2)).toBeLessThan(5);
    expect(seen.size).toBeGreaterThan(N * 0.999);
  });

  it("misst Inversionen und Mindest-Tausche richtig", () => {
    expect(countInversions(tiles(1, 2, 3))).toBe(0);
    expect(countInversions(tiles(3, 2, 1))).toBe(3);
    expect(minSwaps(tiles(1, 2, 3, 4))).toBe(0);
    expect(minSwaps(tiles(2, 1, 4, 3))).toBe(2);
    expect(minSwaps(tiles(4, 1, 2, 3))).toBe(3);
  });

  it("zählt Felder am richtigen Platz und tauscht ohne Original zu ändern", () => {
    const t = tiles(1, 3, 2, 4);
    expect(countInPlace(t)).toBe(2);
    const swapped = swap(t, 1, 2);
    expect(isSorted(swapped)).toBe(true);
    expect(isSorted(t)).toBe(false);
  });
});

describe("Zeit", () => {
  it("formatiert Millisekunden lesbar, auch über eine Minute", () => {
    expect(formatDuration(8421)).toBe("8,421 s");
    expect(formatDuration(65021)).toBe("1:05,021");
  });

  it("liest .NET-TimeSpan-Text", () => {
    expect(parseTimeSpan("00:00:08.4210000")).toBe(8421);
    expect(parseTimeSpan("00:01:05.0210000")).toBe(65021);
    expect(parseTimeSpan("00:00:09")).toBe(9000);
    expect(parseTimeSpan("1.00:00:00")).toBe(86400000);
    expect(parseTimeSpan("Quatsch")).toBeNaN();
  });
});

describe("Schwierigkeiten", () => {
  it("hat genau Easy, Medium und Hard, jede schneller als die davor", () => {
    expect(DIFFICULTIES.map((d) => d.label)).toEqual(["Easy", "Medium", "Hard"]);
    for (let i = 1; i < DIFFICULTIES.length; i++) {
      expect(DIFFICULTIES[i].botStepMs).toBeLessThan(DIFFICULTIES[i - 1].botStepMs);
    }
  });

  it("passt zu den Namen der RestAPI und ignoriert Unbekanntes", () => {
    expect(difficultyFromApi("SuperHard")?.id).toBe("hard"); // alte Super-Hard-Zeiten zählen als Hard
    expect(parseDifficultyId("superhard")).toBe("hard");
    expect(difficultyFromApi("Hard")?.id).toBe("hard");
    expect(difficultyFromApi(null)).toBeUndefined();
    expect(parseDifficultyId("impossible")).toBeUndefined();
  });
});
