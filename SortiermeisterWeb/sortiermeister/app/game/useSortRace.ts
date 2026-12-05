"use client";
/**
 * Die komplette Spiellogik, getrennt von der Darstellung.
 *
 * Ablauf einer Runde:
 *   countdown (3, 2, 1)  →  playing  →  won  (du warst zuerst sortiert)
 *                                    →  lost (der Bot war zuerst fertig)
 *
 * Wichtig: Jede Runde bekommt eine eigene Nummer (`roundRef`). Ein Bot-Schritt,
 * der noch von einer alten Runde unterwegs ist, sieht die falsche Nummer und hört auf.
 * (Früher liefen nach "Nochmal spielen" manchmal zwei Bots gleichzeitig.)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ALGORITHMS, type AlgorithmId } from "./algorithms";
import type { SortStep } from "./algorithms/types";
import { createTiles, isSorted, swap, type Tile } from "../lib/numbers";

export type Phase = "countdown" | "playing" | "won" | "lost";

const COUNTDOWN_FROM = 3;

export function useSortRace({ algorithm, botStepMs }: { algorithm: AlgorithmId; botStepMs: number }) {
  const [phase, setPhase] = useState<Phase>("countdown");
  const [countdown, setCountdown] = useState(COUNTDOWN_FROM);
  const [playerTiles, setPlayerTiles] = useState<Tile[]>([]);
  const [botTiles, setBotTiles] = useState<Tile[]>([]);
  const [botComparing, setBotComparing] = useState<[number, number] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  /** performance.now() beim Startschuss bzw. beim Ende, für die Stoppuhr */
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);

  const roundRef = useRef(0);
  const phaseRef = useRef<Phase>("countdown");
  const timersRef = useRef<number[]>([]);
  // Tempo als Ref: Ändert das Admin-Panel es während einer Runde, startet die Runde nicht neu,
  // der nächste Bot-Schritt nimmt einfach das neue Tempo.
  const stepMsRef = useRef(botStepMs);
  useEffect(() => {
    stepMsRef.current = botStepMs;
  }, [botStepMs]);

  const changePhase = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  /** setTimeout, das nur ausgeführt wird, wenn die Runde noch dieselbe ist */
  const later = (round: number, ms: number, fn: () => void) => {
    timersRef.current.push(window.setTimeout(() => round === roundRef.current && fn(), ms));
  };

  const runBot = (round: number, startTiles: Tile[]) => {
    const steps = ALGORITHMS[algorithm].run(startTiles);
    const tick = () => {
      if (phaseRef.current !== "playing") return;
      const next: IteratorResult<SortStep> = steps.next();
      if (next.done || next.value.comparing === null) {
        // Bot ist fertig sortiert, bevor du es warst.
        setBotTiles(next.done ? startTiles.toSorted((a, b) => a.value - b.value) : next.value.tiles);
        setBotComparing(null);
        setFinishedAt(performance.now());
        changePhase("lost");
        return;
      }
      setBotTiles(next.value.tiles);
      setBotComparing(next.value.comparing);
      later(round, stepMsRef.current, tick);
    };
    tick();
  };

  /** Neue Runde: neue Zahlen, Countdown, dann Start für dich und den Bot gleichzeitig. */
  const start = useCallback(() => {
    clearTimers();
    const round = ++roundRef.current;
    const tiles = createTiles();
    setPlayerTiles(tiles);
    setBotTiles(tiles);
    setBotComparing(null);
    setSelected(null);
    setMoves(0);
    setStartedAt(null);
    setFinishedAt(null);
    setCountdown(COUNTDOWN_FROM);
    changePhase("countdown");

    for (let i = 1; i < COUNTDOWN_FROM; i++) later(round, i * 1000, () => setCountdown(COUNTDOWN_FROM - i));
    later(round, COUNTDOWN_FROM * 1000, () => {
      setStartedAt(performance.now());
      changePhase("playing");
      runBot(round, tiles);
    });
    // runBot hängt nur von algorithm ab (Tempo kommt aus stepMsRef).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algorithm]);

  /** Zwei Felder tauschen (per Antippen oder per Ziehen). */
  const swapTiles = (a: number, b: number) => {
    if (phaseRef.current !== "playing" || a === b) return;
    const next = swap(playerTiles, a, b);
    setPlayerTiles(next);
    setSelected(null);
    setMoves((m) => m + 1);
    navigator.vibrate?.(12); // kurzes Ruckeln am Handy (Android)

    if (isSorted(next)) {
      clearTimers(); // Bot anhalten
      setBotComparing(null);
      setFinishedAt(performance.now());
      changePhase("won");
    }
  };

  /** Antippen: erstes Feld merken, beim zweiten tauschen. Nochmal dasselbe = abwählen. */
  const pick = (index: number) => {
    if (phaseRef.current !== "playing") return;
    if (selected === null) return setSelected(index);
    if (selected === index) return setSelected(null);
    swapTiles(selected, index);
  };

  // Aufräumen, wenn die Seite verlassen wird
  useEffect(() => () => clearTimers(), []);

  const timeMs = startedAt !== null && finishedAt !== null ? finishedAt - startedAt : null;

  return {
    phase, countdown, playerTiles, botTiles, botComparing, selected, moves,
    startedAt, finishedAt, timeMs, start, pick, swapTiles,
  };
}
