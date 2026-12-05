/**
 * Rechnen fürs Ziehen der Balken (ohne React, damit es testbar ist).
 * `centers` = x-Mitte jeder Spalte in Bildschirm-Pixeln, von links nach rechts.
 */

/** Ab so vielen Pixeln Bewegung zählt es als Ziehen statt Antippen */
export const DRAG_THRESHOLD = 6;

/** Über welcher Spalte ist der Finger gerade? Die mit der nächsten Mitte (außerhalb: die äußerste). */
export function nearestIndex(centers: readonly number[], x: number): number {
  let best = 0;
  for (let i = 1; i < centers.length; i++) if (Math.abs(centers[i] - x) < Math.abs(centers[best] - x)) best = i;
  return best;
}

/**
 * Wie weit darf der gezogene Balken seitlich wandern? Höchstens bis zur ersten bzw. letzten Spalte
 * plus `slack` Pixel, damit er nicht aus der Reihe fliegt.
 */
export function clampOffset(centers: readonly number[], from: number, dx: number, slack = 16): number {
  if (centers.length === 0) return 0;
  const min = centers[0] - centers[from] - slack;
  const max = centers[centers.length - 1] - centers[from] + slack;
  return Math.min(max, Math.max(min, dx));
}

/** Ist das schon Ziehen oder noch ein Tipp (Finger zittert ein bisschen)? */
export function isDragStart(dx: number, dy: number, threshold = DRAG_THRESHOLD): boolean {
  return Math.hypot(dx, dy) >= threshold;
}
