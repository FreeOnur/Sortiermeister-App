/**
 * Schritte für den Bereich "Algorithmen" (ansehen und üben).
 *
 * Anders als die Bot-Algorithmen (game/algorithms) liefert jeder Schritt hier auch
 * eine Erklärung und, wenn man selbst entscheiden kann, eine Ja/Nein-Frage zum Üben.
 * Ein Schritt zeigt die Reihe VOR der Aktion; der nächste Schritt zeigt das Ergebnis.
 */
import type { Tile } from "../lib/numbers";

export type LearnStep = {
  tiles: Tile[];
  /** Die zwei Felder, um die es gerade geht (rot markiert) */
  comparing: [number, number] | null;
  /** Felder, die schon fertig sind bzw. zum sortierten Bereich gehören (blau) */
  settled: number[];
  /** Was hier passiert, in einem Satz */
  text: string;
  /** Frage zum Üben. null = hier gibt es nichts zu entscheiden (z. B. Endstand). */
  question: { prompt: string; yes: string; no: string; answer: boolean } | null;
};

export type LearnAlgorithm = {
  label: string;
  /** Die Idee in einem Satz */
  idea: string;
  /** Vergleich aus dem Alltag */
  everyday: string;
  /** So geht's, Schritt für Schritt */
  howTo: string[];
  /** Stärken und Schwächen, kurz */
  goodToKnow: string;
  steps: (tiles: readonly Tile[]) => LearnStep[];
};

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

function finish(a: Tile[], compares: number, swaps: number): LearnStep {
  return {
    tiles: [...a],
    comparing: null,
    settled: range(0, a.length),
    text: `Fertig sortiert: ${compares} Vergleiche, ${swaps} Mal getauscht.`,
    question: null,
  };
}

function bubbleSteps(input: readonly Tile[]): LearnStep[] {
  const a = [...input];
  const out: LearnStep[] = [];
  let compares = 0;
  let swaps = 0;
  for (let i = 0; i < a.length; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - i - 1; j++) {
      const [x, y] = [a[j].value, a[j + 1].value];
      const swap = x > y;
      compares++;
      out.push({
        tiles: [...a],
        comparing: [j, j + 1],
        settled: range(a.length - i, a.length),
        text: swap ? `${x} ist größer als ${y}, also tauschen.` : `${x} ist kleiner als ${y}, also stehen lassen.`,
        question: { prompt: `${x} und ${y}: tauschen?`, yes: "Tauschen", no: "Nicht tauschen", answer: swap },
      });
      if (swap) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
        swaps++;
      }
    }
    if (!swapped) break; // eine Runde ohne Tausch: alles sortiert
  }
  out.push(finish(a, compares, swaps));
  return out;
}

function insertionSteps(input: readonly Tile[]): LearnStep[] {
  const a = [...input];
  const out: LearnStep[] = [];
  let compares = 0;
  let swaps = 0;
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0; j--) {
      const [x, y] = [a[j - 1].value, a[j].value];
      const swap = x > y;
      compares++;
      out.push({
        tiles: [...a],
        comparing: [j - 1, j],
        settled: range(0, i + 1).filter((k) => k !== j && k !== j - 1),
        text: swap
          ? `${y} ist kleiner als ${x}, also rutscht ${y} eins nach links.`
          : `${y} ist nicht kleiner als ${x}, also bleibt ${y} hier stehen.`,
        question: { prompt: `Rutscht ${y} vor die ${x}?`, yes: "Ja, tauschen", no: "Nein, bleibt", answer: swap },
      });
      if (!swap) break;
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
      swaps++;
    }
  }
  out.push(finish(a, compares, swaps));
  return out;
}

function selectionSteps(input: readonly Tile[]): LearnStep[] {
  const a = [...input];
  const out: LearnStep[] = [];
  let compares = 0;
  let swaps = 0;
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) {
      const [m, y] = [a[min].value, a[j].value];
      const smaller = y < m;
      compares++;
      out.push({
        tiles: [...a],
        comparing: [min, j],
        settled: range(0, i),
        text: smaller
          ? `${y} ist kleiner als ${m}. Neue kleinste Zahl: ${y}.`
          : `${y} ist nicht kleiner als ${m}. Die kleinste Zahl bleibt ${m}.`,
        question: { prompt: `Ist ${y} kleiner als die bisher kleinste Zahl ${m}?`, yes: "Ja, kleiner", no: "Nein", answer: smaller },
      });
      if (smaller) min = j;
    }
    if (min !== i) {
      out.push({
        tiles: [...a],
        comparing: [i, min],
        settled: range(0, i),
        text: `Die kleinste Zahl ${a[min].value} kommt nach vorne an Platz ${i + 1}.`,
        question: null,
      });
      [a[i], a[min]] = [a[min], a[i]];
      swaps++;
    }
  }
  out.push(finish(a, compares, swaps));
  return out;
}

export const LEARN_ALGORITHMS = {
  bubble: {
    label: "Bubble Sort",
    idea: "Immer zwei Nachbarn vergleichen und tauschen, wenn der linke größer ist.",
    everyday: "Wie Blasen im Wasser: Die größte Zahl steigt bei jeder Runde ganz nach rechts auf.",
    howTo: [
      "Fang ganz links an und vergleiche die ersten zwei Zahlen.",
      "Ist die linke größer, tausch sie.",
      "Geh eins weiter nach rechts und mach dasselbe bis zum Ende.",
      "Jetzt steht die größte Zahl ganz rechts. Wiederhole alles für den Rest.",
      "Gab es in einer Runde keinen Tausch, bist du fertig.",
    ],
    goodToKnow: "Sehr einfach zu verstehen, aber bei vielen Zahlen langsam. Fast sortierte Reihen sind schnell fertig.",
    steps: bubbleSteps,
  },
  insertion: {
    label: "Insertion Sort",
    idea: "Eine Zahl nach der anderen nehmen und links an die richtige Stelle schieben.",
    everyday: "Wie Spielkarten auf der Hand: Jede neue Karte steckst du gleich an die passende Stelle.",
    howTo: [
      "Links ist dein sortierter Bereich. Am Anfang ist das nur die erste Zahl.",
      "Nimm die nächste Zahl dazu.",
      "Ist sie kleiner als ihr linker Nachbar, rutscht sie eins nach links.",
      "Das wiederholst du, bis links von ihr nichts Größeres mehr steht.",
      "Dann kommt die nächste Zahl dran, bis alle einsortiert sind.",
    ],
    goodToKnow: "Gut bei wenigen oder fast sortierten Zahlen. So sortieren viele Menschen ganz von selbst.",
    steps: insertionSteps,
  },
  selection: {
    label: "Selection Sort",
    idea: "Die kleinste Zahl suchen und nach vorne holen, dann die nächstkleinere und so weiter.",
    everyday: "Wie beim Aufstellen nach Größe: Wer ist der Kleinste? Nach vorne. Wer ist der Nächste?",
    howTo: [
      "Merk dir die erste Zahl als bisher kleinste.",
      "Geh alle anderen durch. Findest du eine kleinere, merk dir die stattdessen.",
      "Am Ende tauschst du die kleinste Zahl ganz nach vorne.",
      "Der vordere Platz ist jetzt fertig. Mach dasselbe mit dem Rest.",
    ],
    goodToKnow: "Braucht immer gleich viele Vergleiche, egal wie die Zahlen liegen, tauscht aber sehr selten.",
    steps: selectionSteps,
  },
} satisfies Record<string, LearnAlgorithm>;

export type LearnAlgorithmId = keyof typeof LEARN_ALGORITHMS;
