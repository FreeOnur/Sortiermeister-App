/**
 * Schritte für den Bereich "Algorithmen" (ansehen und üben).
 *
 * Jeder Schritt zeigt die Reihe VOR der Aktion, der nächste Schritt das Ergebnis.
 * Wo man selbst entscheiden kann, gibt es eine Frage mit zwei Antworten zum Üben.
 * Neuer Algorithmus: Funktion schreiben, die LearnStep[] liefert, und in LEARN_ALGORITHMS eintragen.
 */
import type { Tile } from "../lib/numbers";

export type LearnStep = {
  tiles: Tile[];
  /** Die zwei Felder, um die es gerade geht (rot markiert) */
  comparing: [number, number] | null;
  /** Felder, die schon an ihrem endgültigen Platz stehen bzw. sortiert sind (blau) */
  settled: number[];
  /** Was hier passiert, kurz */
  text: string;
  /** Frage zum Üben. null = nichts zu entscheiden, nur "Weiter". */
  question: { prompt: string; yes: string; no: string; answer: boolean } | null;
};

/** Laufzeit in O-Notation (n = Anzahl der Zahlen) */
export type Complexity = { best: string; average: string; worst: string; memory: string };

export type LearnAlgorithm = {
  label: string;
  /** Die Idee in einem Satz */
  idea: string;
  /** So geht's, höchstens drei kurze Schritte */
  howTo: string[];
  complexity: Complexity;
  steps: (tiles: readonly Tile[]) => LearnStep[];
};

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** Sammelt Schritte und zählt mit, damit am Ende "x Vergleiche" dasteht. */
function recorder(input: readonly Tile[]) {
  const a = [...input];
  const out: LearnStep[] = [];
  const settled = new Set<number>();
  let compares = 0;
  return {
    a,
    settled,
    ask(comparing: [number, number], text: string, question: LearnStep["question"]) {
      compares++;
      out.push({ tiles: [...a], comparing, settled: [...settled], text, question });
    },
    show(comparing: [number, number] | null, text: string) {
      out.push({ tiles: [...a], comparing, settled: [...settled], text, question: null });
    },
    swap(i: number, j: number) {
      [a[i], a[j]] = [a[j], a[i]];
    },
    done(): LearnStep[] {
      out.push({
        tiles: [...a],
        comparing: null,
        settled: range(0, a.length),
        text: `Fertig! ${compares} Vergleiche.`,
        question: null,
      });
      return out;
    },
  };
}

const swapQuestion = (x: number, y: number, answer: boolean) => ({
  prompt: `${x} und ${y}: tauschen?`,
  yes: "Tauschen",
  no: "Nicht tauschen",
  answer,
});

function bubbleSteps(input: readonly Tile[]): LearnStep[] {
  const r = recorder(input);
  const { a } = r;
  for (let i = 0; i < a.length; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - i - 1; j++) {
      const [x, y] = [a[j].value, a[j + 1].value];
      r.ask([j, j + 1], x > y ? `${x} > ${y}: tauschen.` : `${x} < ${y}: bleibt.`, swapQuestion(x, y, x > y));
      if (x > y) {
        r.swap(j, j + 1);
        swapped = true;
      }
    }
    r.settled.add(a.length - i - 1);
    if (!swapped) break;
  }
  return r.done();
}

function insertionSteps(input: readonly Tile[]): LearnStep[] {
  const r = recorder(input);
  const { a } = r;
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0; j--) {
      const [x, y] = [a[j - 1].value, a[j].value];
      r.ask([j - 1, j], x > y ? `${y} < ${x}: ${y} rutscht nach links.` : `${y} > ${x}: ${y} bleibt.`, swapQuestion(x, y, x > y));
      if (x <= y) break;
      r.swap(j - 1, j);
    }
  }
  return r.done();
}

function selectionSteps(input: readonly Tile[]): LearnStep[] {
  const r = recorder(input);
  const { a } = r;
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) {
      const [m, y] = [a[min].value, a[j].value];
      r.ask([min, j], y < m ? `${y} ist die neue Kleinste.` : `${m} bleibt die Kleinste.`, {
        prompt: `Ist ${y} kleiner als ${m}?`,
        yes: "Ja",
        no: "Nein",
        answer: y < m,
      });
      if (y < m) min = j;
    }
    if (min !== i) {
      r.show([i, min], `${a[min].value} kommt nach vorne.`);
      r.swap(i, min);
    }
    r.settled.add(i);
  }
  return r.done();
}

/** Quick Sort (Lomuto): letzte Zahl ist das Pivot, Kleinere nach links, Pivot in die Mitte. */
function quickSteps(input: readonly Tile[]): LearnStep[] {
  const r = recorder(input);
  const { a } = r;
  function sort(lo: number, hi: number) {
    if (lo > hi) return;
    if (lo === hi) {
      r.settled.add(lo);
      return;
    }
    const p = a[hi].value;
    let i = lo;
    for (let j = lo; j < hi; j++) {
      const x = a[j].value;
      r.ask([j, hi], x < p ? `${x} < ${p}: nach links.` : `${x} > ${p}: bleibt rechts.`, {
        prompt: `Ist ${x} kleiner als das Pivot ${p}?`,
        yes: "Ja",
        no: "Nein",
        answer: x < p,
      });
      if (x < p) {
        r.swap(i, j);
        i++;
      }
    }
    if (i !== hi) {
      r.show([i, hi], `Pivot ${p} kommt an seinen Platz.`);
      r.swap(i, hi);
    }
    r.settled.add(i);
    sort(lo, i - 1);
    sort(i + 1, hi);
  }
  sort(0, a.length - 1);
  return r.done();
}

/** Merge Sort: halbieren, beide Hälften sortieren, dann reißverschlussartig zusammenführen. */
function mergeSteps(input: readonly Tile[]): LearnStep[] {
  const r = recorder(input);
  const { a } = r;
  function sort(lo: number, hi: number) {
    if (hi - lo <= 1) return;
    const mid = Math.floor((lo + hi) / 2);
    sort(lo, mid);
    sort(mid, hi);
    const left = a.slice(lo, mid);
    const right = a.slice(mid, hi);
    const merged: Tile[] = [];
    const full = lo === 0 && hi === a.length; // letzter Durchgang: was einsortiert ist, ist fertig
    const write = () => a.splice(lo, hi - lo, ...merged, ...left, ...right);
    while (left.length && right.length) {
      const L = lo + merged.length;
      const R = L + left.length;
      const [l, rv] = [left[0].value, right[0].value];
      r.ask([L, R], `${Math.min(l, rv)} ist kleiner und kommt zuerst.`, {
        prompt: "Welche Zahl kommt zuerst?",
        yes: String(l),
        no: String(rv),
        answer: l <= rv,
      });
      merged.push(l <= rv ? left.shift()! : right.shift()!);
      write();
      if (full) r.settled.add(lo + merged.length - 1);
    }
    merged.push(...left, ...right);
    left.length = right.length = 0;
    write();
  }
  sort(0, a.length);
  return r.done();
}

/** Heap Sort: Zahlen als Baum ordnen (Eltern größer als Kinder), dann immer die Spitze nach hinten. */
function heapSteps(input: readonly Tile[]): LearnStep[] {
  const r = recorder(input);
  const { a } = r;
  function siftDown(i: number, size: number) {
    for (;;) {
      const l = 2 * i + 1;
      const rt = l + 1;
      if (l >= size) return;
      let c = l;
      if (rt < size) {
        const bigger = a[l].value >= a[rt].value;
        r.ask([l, rt], `${Math.max(a[l].value, a[rt].value)} ist das größere Kind.`, {
          prompt: "Welches Kind ist größer?",
          yes: String(a[l].value),
          no: String(a[rt].value),
          answer: bigger,
        });
        c = bigger ? l : rt;
      }
      const [child, parent] = [a[c].value, a[i].value];
      r.ask([i, c], child > parent ? `${child} > ${parent}: Kind steigt nach oben.` : `${parent} bleibt oben.`, swapQuestion(parent, child, child > parent));
      if (child <= parent) return;
      r.swap(i, c);
      i = c;
    }
  }
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) siftDown(i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    r.show([0, end], `Größte Zahl ${a[0].value} kommt nach hinten.`);
    r.swap(0, end);
    r.settled.add(end);
    siftDown(0, end);
  }
  return r.done();
}

export const LEARN_ALGORITHMS = {
  bubble: {
    label: "Bubble Sort",
    idea: "Nachbarn vergleichen und tauschen, bis nichts mehr getauscht wird.",
    howTo: ["Zwei Nachbarn vergleichen.", "Ist der linke größer: tauschen.", "Die Größte wandert so nach rechts."],
    complexity: { best: "n", average: "n²", worst: "n²", memory: "1" },
    steps: bubbleSteps,
  },
  insertion: {
    label: "Insertion Sort",
    idea: "Jede Zahl links an die richtige Stelle schieben, wie Spielkarten.",
    howTo: ["Nächste Zahl nehmen.", "Nach links schieben, solange links eine größere steht.", "Links ist alles sortiert."],
    complexity: { best: "n", average: "n²", worst: "n²", memory: "1" },
    steps: insertionSteps,
  },
  selection: {
    label: "Selection Sort",
    idea: "Die kleinste Zahl suchen und nach vorne holen. Dann die nächste.",
    howTo: ["Alle durchgehen, die Kleinste merken.", "Kleinste nach vorne tauschen.", "Mit dem Rest wiederholen."],
    complexity: { best: "n²", average: "n²", worst: "n²", memory: "1" },
    steps: selectionSteps,
  },
  quick: {
    label: "Quick Sort",
    idea: "Ein Pivot wählen: Kleinere nach links, Größere nach rechts. Dann beide Seiten genauso.",
    howTo: ["Letzte Zahl ist das Pivot.", "Kleinere nach links bringen.", "Pivot in die Mitte, Seiten einzeln sortieren."],
    complexity: { best: "n log n", average: "n log n", worst: "n²", memory: "log n" },
    steps: quickSteps,
  },
  merge: {
    label: "Merge Sort",
    idea: "Halbieren, beide Hälften sortieren, dann zusammenführen.",
    howTo: ["Teilen, bis jede Gruppe nur eine Zahl hat.", "Zwei Gruppen zusammenführen:", "immer die kleinere vordere Zahl zuerst."],
    complexity: { best: "n log n", average: "n log n", worst: "n log n", memory: "n" },
    steps: mergeSteps,
  },
  heap: {
    label: "Heap Sort",
    idea: "Zahlen als Baum ordnen, die Größte steht oben. Die immer nach hinten.",
    howTo: ["Kinder von Platz k: 2k+1 und 2k+2.", "Größeres Kind steigt auf, wenn es größer ist.", "Spitze nach hinten, Rest neu ordnen."],
    complexity: { best: "n log n", average: "n log n", worst: "n log n", memory: "1" },
    steps: heapSteps,
  },
} satisfies Record<string, LearnAlgorithm>;

export type LearnAlgorithmId = keyof typeof LEARN_ALGORITHMS;
