"use client";
/**
 * Zeichnet eine Zahlenreihe als Balken: je größer die Zahl, desto höher der Balken.
 * Sortiert sieht die Reihe aus wie eine Treppe. Das ist die Idee der ganzen Seite.
 *
 * Wird für dich (bedienbar), den Bot (nur anschauen) und die Demos benutzt.
 *
 * Bedienung (Maus und Finger gleich), NUR in deiner Reihe:
 *  - Antippen: erster Tipp wählt aus, zweiter Tipp tauscht. Geht immer.
 *  - Ziehen (Drag & Drop, im Admin-Panel abschaltbar): Balken festhalten, er hängt am Finger.
 *    Der Balken darunter rutscht schon mal auf den frei gewordenen Platz (Vorschau),
 *    loslassen = tauschen. Zurück auf den eigenen Platz ziehen = abbrechen.
 *  Die GANZE Spalte ist die Tippfläche, nicht nur der Balken. So trifft man auch die kleine 3.
 *
 * Warum flüssig: Während des Ziehens wird der Balken direkt über einen MotionValue bewegt
 * (kein React-Neuzeichnen pro Mausbewegung). Neu gezeichnet wird nur, wenn sich das Ziel ändert.
 * Platztausch (Antippen, Ziehen, Bot) per FLIP: nach dem Tausch bekommt jeder Balken, der den Platz
 * gewechselt hat, seine alte Position als Verschiebung dazu und federt dann auf 0. Beim Loslassen
 * steht der Balken also genau dort weiter, wo der Finger ihn hingezogen hat, und gleitet ins Fach.
 */
import { animate, motion, motionValue, useReducedMotion, type MotionValue } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { MAX_VALUE, type Tile } from "../lib/numbers";
import { clampOffset, dragThreshold, isDragStart, isTapAfterAll, nearestIndex } from "../lib/dragDrop";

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
  /** Darf man ziehen? (Admin-Panel "Drag & Drop erlaubt"). Aus = nur antippen. */
  allowDrag?: boolean;
  disabled?: boolean;
  /** Bot-Tempo in ms: Platztausch dauert dann kürzer als ein Schritt (kein Ruckeln bei schnellem Bot) */
  swapMs?: number;
  className?: string;
};

/** Feder für Vorschau beim Ziehen und Zurückgleiten: kritisch gedämpft, schießt nie übers Ziel */
const SWAP_SPRING = { type: "spring", stiffness: 520, damping: 46 } as const;
/** Platztausch: feste Dauer, sanft auslaufend, ohne Nachschwingen */
const SWAP_EASE = [0.22, 0.9, 0.3, 1] as const;
const SWAP_SECONDS = 0.32;
const LIFT_SPRING = { type: "spring", stiffness: 500, damping: 30 } as const;

/** Läuft gerade ein Ziehen: alles, was nur die Handler brauchen (kein Neuzeichnen nötig) */
type DragInfo = {
  pointerId: number;
  from: number;
  fromId: number;
  startX: number;
  startY: number;
  startTime: number;
  /** Ab wie vielen Pixeln es Ziehen ist (Maus weniger als Finger) */
  threshold: number;
  /** Weiteste Entfernung vom Startpunkt bisher */
  maxDistance: number;
  /** x-Mitte jeder Spalte beim Anfassen */
  centers: number[];
  moved: boolean;
  over: number;
};

export default function Bars({
  tiles,
  variant,
  selected = null,
  comparing = null,
  settled = [],
  onPick,
  onSwap,
  allowDrag = true,
  disabled,
  swapMs,
  className = "",
}: BarsProps) {
  const sortedValues = tiles.map((t) => t.value).sort((a, b) => a - b);
  const interactive = Boolean(onPick);
  const canDrag = interactive && allowDrag && Boolean(onSwap);
  const reduceMotion = useReducedMotion();

  const listRef = useRef<HTMLOListElement>(null);
  const dragRef = useRef<DragInfo | null>(null);
  // Seitliche Verschiebung pro Feld (nach id), damit sie beim Tauschen am richtigen Balken bleibt
  const [offsets] = useState(() => new Map<number, MotionValue<number>>());
  const offsetFor = (id: number) => {
    let mv = offsets.get(id);
    if (!mv) offsets.set(id, (mv = motionValue(0)));
    return mv;
  };
  // Beim Tauschen: kleiner Hüpfer nach oben (hop) und Ebene (z), damit Balken sauber
  // übereinander statt ineinander laufen
  const [lifts] = useState(() => new Map<number, { hop: MotionValue<number>; z: MotionValue<number> }>());
  const liftFor = (id: number) => {
    let l = lifts.get(id);
    if (!l) lifts.set(id, (l = { hop: motionValue(0), z: motionValue(2) })); // 2 = normale Ebene
    return l;
  };
  // Nur das, was man sieht: welcher Balken hängt am Finger, über welchem Platz ist er
  const [dragView, setDragView] = useState<{ fromId: number; over: number } | null>(null);
  const view = disabled ? null : dragView; // Runde vorbei: laufendes Ziehen zählt nicht mehr

  // Runde endet mitten im Ziehen (z. B. Bot fertig): Ziehen vergessen, sonst hängt es in der nächsten Runde.
  // (Gesperrte Knöpfe bekommen evtl. kein pointerup mehr.)
  const [wasDisabled, setWasDisabled] = useState(disabled);
  if (wasDisabled !== disabled) {
    setWasDisabled(disabled);
    if (disabled) setDragView(null);
  }
  useEffect(() => {
    if (!disabled) return;
    dragRef.current = null;
    offsets.forEach((mv) => (reduceMotion ? mv.set(0) : animate(mv, 0, SWAP_SPRING)));
  }, [disabled, offsets, reduceMotion]);

  const glide = (mv: MotionValue<number>, to: number) => {
    if (reduceMotion) mv.set(to);
    else animate(mv, to, SWAP_SPRING);
  };

  // FLIP: Reihenfolge geändert → jeder umgezogene Balken startet optisch an seiner alten Stelle.
  // Läuft vor dem Zeichnen, daher sieht man nie einen Sprung.
  const prevOrder = useRef<number[]>([]);
  useLayoutEffect(() => {
    const ids = tiles.map((t) => t.id);
    const before = prevOrder.current;
    prevOrder.current = ids;
    const list = listRef.current;
    if (!list || before.length !== ids.length) return;
    const centers = Array.from(list.children, (li) => {
      const el = li as HTMLElement;
      return el.offsetLeft + el.offsetWidth / 2;
    });
    // Bot: fertig, bevor der nächste Schritt kommt
    const duration = swapMs ? Math.min(swapMs * 0.8, 260) / 1000 : SWAP_SECONDS;
    ids.forEach((id, index) => {
      const old = before.indexOf(id);
      if (old === -1 || old === index) return;
      const mv = offsetFor(id);
      // jump statt set: kein Schwung aus dem Sprung mitnehmen
      if (reduceMotion) return mv.jump(0);
      const delta = centers[old] - centers[index];
      mv.jump(mv.get() + delta);
      animate(mv, 0, { type: "tween", ease: SWAP_EASE, duration });
      if (Math.abs(delta) < 4) return; // nach dem Ziehen schon fast am Platz: kein Hüpfer
      // Wer nach links wandert, hüpft und läuft OBEN drüber; der andere läuft unten HINTER den anderen durch
      const { hop, z } = liftFor(id);
      const overTop = delta > 0;
      z.set(overTop ? 6 : 1); // 1 = unter den ruhenden Balken (2), nie unter den Hintergrund
      if (overTop) animate(hop, [0, swapMs ? -6 : -26, 0], { duration, ease: "easeInOut" });
      window.setTimeout(() => z.set(2), duration * 1000 + 30);
    });
    // offsetFor/liftFor nur Zugriff auf stabile Maps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles, offsets, reduceMotion, swapMs]);

  /** Alles zurück an seinen Platz (abbrechen) */
  function resetDrag() {
    dragRef.current = null;
    setDragView(null);
    offsets.forEach((mv) => glide(mv, 0));
  }
  const resetRef = useRef(resetDrag);
  useEffect(() => {
    resetRef.current = resetDrag;
  });

  // Sicherheitsnetz: Loslassen, das den Balken nicht erreicht (Finger neben der Reihe, Fenster gewechselt),
  // darf kein Ziehen hängen lassen. Sonst bleiben Balken verschoben (übereinander / Lücke) und nichts geht mehr.
  useEffect(() => {
    const end = (e: globalThis.PointerEvent) => {
      if (dragRef.current?.pointerId === e.pointerId) resetRef.current();
    };
    const blur = () => dragRef.current && resetRef.current();
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", blur);
    };
  }, []);

  function handleDown(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    // Altes Ziehen hängt noch (sollte nicht passieren): aufräumen statt alles zu blockieren
    if (dragRef.current) resetDrag();
    const list = listRef.current;
    if (!list) return;
    let captured = true;
    try {
      event.currentTarget.setPointerCapture(event.pointerId); // Bewegungen kommen an, auch außerhalb der Reihe
    } catch {
      captured = false; // Zeiger schon weg (sehr schneller Tipp): dann nur Antippen, kein Ziehen
    }
    // Mitten aus dem Layout (offsetLeft), nicht aus getBoundingClientRect: das enthielte laufende Animationen
    const left = list.getBoundingClientRect().left;
    const centers = Array.from(list.children, (li) => {
      const el = li as HTMLElement;
      return left + el.offsetLeft + el.offsetWidth / 2;
    });
    dragRef.current = {
      pointerId: event.pointerId,
      from: index,
      fromId: tiles[index].id,
      startX: event.clientX,
      startY: event.clientY,
      startTime: event.timeStamp,
      threshold: captured ? dragThreshold(event.pointerType) : Infinity,
      maxDistance: 0,
      centers,
      moved: false,
      over: index,
    };
  }

  function handleMove(event: PointerEvent<HTMLButtonElement>) {
    const d = dragRef.current;
    if (!d || event.pointerId !== d.pointerId || disabled) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    d.maxDistance = Math.max(d.maxDistance, Math.hypot(dx, dy));
    if (!d.moved) {
      if (!isDragStart(dx, dy, d.threshold)) return;
      d.moved = true;
      setDragView({ fromId: d.fromId, over: d.from });
    }
    offsetFor(d.fromId).set(clampOffset(d.centers, d.from, dx));

    const over = nearestIndex(d.centers, event.clientX);
    if (over === d.over) return;
    // Alter Zielbalken zurück, neuer rutscht auf den frei gewordenen Platz (Vorschau des Tauschs)
    if (d.over !== d.from) glide(offsetFor(tiles[d.over].id), 0);
    if (over !== d.from) glide(offsetFor(tiles[over].id), d.centers[d.from] - d.centers[over]);
    d.over = over;
    setDragView({ fromId: d.fromId, over });
    navigator.vibrate?.(4);
  }

  function handleUp(event: PointerEvent<HTMLButtonElement>) {
    const d = dragRef.current;
    if (!d || event.pointerId !== d.pointerId) return;
    if (!d.moved) {
      dragRef.current = null;
      if (!disabled) onPick?.(d.from); // war nur ein Tipp
      return;
    }
    if (disabled) return resetDrag();
    if (d.over === d.from) {
      // Nur kurz gewackelt und gleich wieder los: als Antippen zählen statt nichts zu tun
      const tap = isTapAfterAll(d.maxDistance, event.timeStamp - d.startTime);
      resetDrag();
      if (tap) onPick?.(d.from);
      return;
    }
    dragRef.current = null;
    setDragView(null);
    // Erst alle Balken Richtung Platz schicken: Klappt der Tausch nicht (Runde gerade vorbei),
    // bleibt so nichts verschoben. Klappt er, setzt der FLIP oben die zwei getauschten richtig an.
    offsets.forEach((mv) => glide(mv, 0));
    onSwap?.(d.from, d.over);
  }

  function handleCancel(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId === event.pointerId) resetDrag();
  }

  return (
    <ol
      ref={listRef}
      // Kein Rechtsklick-Menü und kein Lange-Drücken-Menü auf den Balken (passiert sonst aus Versehen)
      onContextMenu={(e) => e.preventDefault()}
      className={`relative flex items-end gap-[3px] border-b-2 border-graphite/70 pb-1 select-none [-webkit-touch-callout:none] sm:gap-2 ${
        canDrag ? "touch-none" : interactive ? "touch-manipulation" : ""
      } ${interactive && disabled ? "pointer-events-none" : ""} ${className}`}
    >
      {tiles.map((tile, index) => {
        const inPlace = sortedValues[index] === tile.value;
        const dragging = view?.fromId === tile.id;
        const isTarget = view !== null && view.over === index && !dragging;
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
            className={`flex w-full items-end justify-center rounded-tile pb-2 font-mono will-change-transform text-base font-semibold tabular sm:text-lg ${look} ${
              dragging
                ? "shadow-[0_14px_24px_-8px_rgb(35_67_196/0.45)]"
                : isSelected
                  ? "shadow-[0_8px_0_-2px_rgb(35_67_196/0.25)]"
                  : ""
            } ${isTarget ? "outline-2 outline-dashed outline-offset-3 outline-ink outline" : ""}`}
            // x: seitliche Verschiebung beim Ziehen (MotionValue, folgt dem Finger ohne Neuzeichnen)
            style={{ height, x: offsetFor(tile.id) }}
            // Neue Runde: Balken wachsen nacheinander weich von unten herein
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: isSelected ? -14 : 0, scale: dragging ? 1.06 : 1 }}
            transition={{ ...LIFT_SPRING, opacity: { duration: 0.25, delay: index * 0.03 }, y: { ...LIFT_SPRING, delay: 0 } }}
          >
            {tile.value}
          </motion.div>
        );

        return (
          <motion.li
            key={tile.id}
            className="relative flex h-full min-w-0 flex-1 items-end"
            // Ziehen ganz oben, sonst die Ebene aus dem Tausch (siehe liftFor)
            style={{ y: liftFor(tile.id).hop, zIndex: dragging ? 10 : isTarget ? 5 : liftFor(tile.id).z }}
          >
            {interactive ? (
              <button
                type="button"
                data-bar-index={index}
                onPointerDown={canDrag ? (e) => handleDown(e, index) : undefined}
                onPointerMove={canDrag ? handleMove : undefined}
                onPointerUp={canDrag ? handleUp : undefined}
                onPointerCancel={canDrag ? handleCancel : undefined}
                onLostPointerCapture={canDrag ? handleCancel : undefined}
                onClick={(e) => {
                  if (disabled) return; // nur während die Runde läuft
                  // Mit Ziehen erledigt pointerup das Antippen; Tastatur (Enter/Leertaste) löst nur click aus
                  if (!canDrag || e.detail === 0) onPick?.(index);
                }}
                disabled={disabled}
                aria-pressed={selected === index}
                aria-label={`${tile.value}${selected === index ? " ausgewählt" : ""}`}
                className={`flex h-full w-full items-end rounded-tile disabled:cursor-default ${
                  canDrag ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-pointer"
                }`}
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
