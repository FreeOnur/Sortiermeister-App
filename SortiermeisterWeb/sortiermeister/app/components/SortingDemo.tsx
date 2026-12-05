"use client";
/**
 * Startseite: eine Reihe Balken, die sich selbst mit Bubble Sort sortiert,
 * kurz stehen bleibt und dann neu gemischt wird. Nur Deko (aria-hidden).
 */
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import Bars from "./Bars";
import { bubbleSort } from "../game/algorithms/bubbleSort";
import { isFairStart, type Tile } from "../lib/numbers";

const START: Tile[] = [31, 9, 44, 17, 3, 26, 50, 12].map((value, id) => ({ id, value }));

/** Neu mischen, bis es weder (fast) sortiert noch (fast) umgekehrt ist. */
function shuffle(tiles: Tile[]): Tile[] {
  for (;;) {
    const copy = [...tiles];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (isFairStart(copy)) return copy;
  }
}

export default function SortingDemo() {
  const reduce = useReducedMotion();
  const [tiles, setTiles] = useState(START);
  const [comparing, setComparing] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (reduce) return;
    let timer: number;
    let steps = bubbleSort(START);

    const tick = () => {
      const next = steps.next();
      if (next.done) {
        // Sortiert: 1,6 s zeigen, dann neu mischen
        timer = window.setTimeout(() => {
          const mixed = shuffle(START);
          setTiles(mixed);
          steps = bubbleSort(mixed);
          timer = window.setTimeout(tick, 600);
        }, 1600);
        return;
      }
      setTiles(next.value.tiles);
      setComparing(next.value.comparing);
      timer = window.setTimeout(tick, 260);
    };
    timer = window.setTimeout(tick, 800);
    return () => window.clearTimeout(timer);
  }, [reduce]);

  return (
    <div aria-hidden="true" className="h-full w-full">
      <Bars tiles={reduce ? [...START].sort((a, b) => a.value - b.value) : tiles} comparing={comparing} variant="demo" className="h-full" />
    </div>
  );
}
