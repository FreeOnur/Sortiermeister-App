"use client";
/**
 * Zeichnet eine Zahlenreihe als Balken: je größer die Zahl, desto höher der Balken.
 * Sortiert sieht die Reihe aus wie eine Treppe. Das ist die Idee der ganzen Seite.
 *
 * Wird für dich (bedienbar), den Bot (nur anschauen) und die Demo auf der Startseite benutzt.
 *
 * Bedienung (Maus und Finger gleich):
 *  - Antippen: erster Tipp wählt aus, zweiter Tipp tauscht.
 *  - Ziehen: Balken festhalten und auf einen anderen ziehen, loslassen = tauschen.
 *  Die GANZE Spalte ist die Tippfläche, nicht nur der Balken. So trifft man auch die kleine 3.
 */
import { motion } from "framer-motion";
import { useRef, useState, type PointerEvent } from "react";
import { MAX_VALUE, type Tile } from "../lib/numbers";

type BarsProps = {
  tiles: readonly Tile[];
  variant: "player" | "bot" | "demo";
  /** Index des ausgewählten Feldes (nur Spieler) */
  selected?: number | null;
  /** Die zwei Felder, die der Bot gerade vergleicht */
  comparing?: readonly [number, number] | null;
  /** Felder, die schon fertig sind (nur Demo, blau hervorgehoben) */
  settled?: readonly number[];
  /** Antippen eines Feldes. Wenn gesetzt, ist die Reihe bedienbar. */
  onPick?: (index: number) => void;
  /** Ein Feld auf ein anderes gezogen */
  onSwap?: (from: number, to: number) => void;
  disabled?: boolean;
  className?: string;
};

/** Ab so vielen Pixeln Bewegung zählt es als Ziehen statt Tippen */
const DRAG_THRESHOLD = 8;

export default function Bars({ tiles, variant, selected = null, comparing = null, settled = [], onPick, onSwap, disabled, className = "" }: BarsProps) {
  const sortedValues = tiles.map((t) => t.value).sort((a, b) => a - b);
  const interactive = Boolean(onPick);

  // Ziehen: von welchem Feld, über welchem Feld gerade, ab wann ist es wirklich ein Ziehen
  const [dragState, setDrag] = useState<{ from: number; over: number; moved: boolean; dx: number } | null>(null);
  const drag = disabled ? null : dragState; // Runde vorbei: laufendes Ziehen zählt nicht mehr
  const startX = useRef(0);

  function indexAt(x: number, y: number): number | null {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-bar-index]");
    return el ? Number(el.dataset.barIndex) : null;
  }

  function handleDown(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (disabled) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId); // damit elementFromPoint andere Spalten findet
    startX.current = event.clientX;
    setDrag({ from: index, over: index, moved: false, dx: 0 });
  }

  function handleMove(event: PointerEvent<HTMLOListElement>) {
    if (!drag) return;
    const moved = drag.moved || Math.abs(event.clientX - startX.current) > DRAG_THRESHOLD;
    const over = indexAt(event.clientX, event.clientY) ?? drag.over;
    setDrag({ ...drag, moved, over, dx: event.clientX - startX.current });
  }

  function handleUp() {
    if (!drag) return setDrag(null);
    if (drag.moved) {
      if (drag.over !== drag.from) onSwap?.(drag.from, drag.over);
    } else {
      onPick?.(drag.from);
    }
    setDrag(null);
  }

  return (
    <ol
      className={`flex items-end gap-[3px] border-b-2 border-graphite/70 pb-1 sm:gap-2 ${interactive ? "touch-none select-none" : ""} ${className}`}
      onPointerMove={interactive ? handleMove : undefined}
      onPointerUp={interactive ? handleUp : undefined}
      onPointerCancel={() => setDrag(null)}
      onPointerLeave={(e) => e.pointerType === "mouse" && drag && handleUp()}
    >
      {tiles.map((tile, index) => {
        const inPlace = sortedValues[index] === tile.value;
        const dragging = drag?.moved && drag.from === index;
        const isTarget = drag?.moved && drag.over === index && drag.from !== index;
        const isSelected = selected === index || dragging;
        const isCompared = comparing?.includes(index) ?? false;
        // Mindesthöhe 24 %, damit auch die 1 noch gut zu sehen ist
        const height = `${24 + (tile.value / MAX_VALUE) * 76}%`;

        // Heft-Look: deine Balken in blauer Tinte, die des Bots mit Rotstift
        const look =
          variant === "player"
            ? isSelected
              ? "border-2 border-ink bg-marker text-graphite"
              : inPlace
                ? "border-2 border-ink bg-ink text-white"
                : "border-2 border-ink bg-card text-ink"
            : variant === "bot"
              ? isCompared
                ? "border-2 border-redpen bg-redpen text-white"
                : inPlace
                  ? "border-2 border-redpen/60 bg-redpen/10 text-redpen"
                  : "border-2 border-redpen/45 bg-card text-redpen"
              : isCompared
                ? "border-2 border-redpen bg-redpen text-white"
                : settled.includes(index)
                  ? "border-2 border-ink/50 bg-ink/10 text-ink"
                  : "border-2 border-graphite/25 bg-card text-graphite/70";

        const bar = (
          <motion.div
            className={`flex w-full items-end justify-center rounded-tile pb-2 font-mono text-base font-semibold tabular sm:text-lg ${look} ${
              isSelected ? "shadow-[0_8px_0_-2px_rgb(35_67_196/0.25)]" : ""
            } ${dragging ? "pointer-events-none" : ""} ${isTarget ? "outline-2 outline-dashed outline-offset-3 outline-ink outline" : ""}`}
            style={{ height }}
            // Beim Ziehen folgt der Balken dem Finger seitwärts
            animate={{ y: isSelected ? -14 : 0, x: dragging ? drag!.dx : 0, scale: dragging ? 1.04 : 1 }}
            transition={dragging ? { x: { duration: 0 }, default: { type: "spring", stiffness: 500, damping: 30 } } : { type: "spring", stiffness: 500, damping: 30 }}
          >
            {tile.value}
          </motion.div>
        );

        return (
          <motion.li
            key={tile.id}
            layout
            transition={{ layout: { type: "spring", stiffness: 420, damping: 34 } }}
            className={`flex h-full min-w-0 flex-1 items-end ${dragging ? "relative z-10" : ""}`}
          >
            {interactive ? (
              <button
                type="button"
                data-bar-index={index}
                onPointerDown={(e) => handleDown(e, index)}
                onClick={(e) => {
                  // Tastatur (Enter/Leertaste) löst nur click aus, kein pointerdown
                  if (e.detail === 0) onPick?.(index);
                }}
                disabled={disabled}
                aria-pressed={selected === index}
                aria-label={`${tile.value}${selected === index ? " ausgewählt" : ""}`}
                className="flex h-full w-full cursor-grab items-end rounded-tile active:cursor-grabbing disabled:cursor-default"
              >
                {bar}
              </button>
            ) : (
              <div className="flex h-full w-full items-end">{bar}</div>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}
