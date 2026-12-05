/**
 * Rechnen fürs Ziehen der Balken (ohne React, damit es testbar ist).
 * `centers` = x-Mitte jeder Spalte in Bildschirm-Pixeln, von links nach rechts.
 */

/**
 * Ab so vielen Pixeln Bewegung zählt es als Ziehen statt Antippen.
 * Finger wackeln beim Tippen deutlich mehr als eine Maus, darum mehr Spielraum bei Touch/Stift.
 */
export const DRAG_THRESHOLD = 8;
export const DRAG_THRESHOLD_TOUCH = 18;

export function dragThreshold(pointerType: string): number {
  return pointerType === "mouse" ? DRAG_THRESHOLD : DRAG_THRESHOLD_TOUCH;
}

/** Losgelassen über dem eigenen Platz, kaum bewegt und schnell: das war ein Tipp, kein abgebrochenes Ziehen. */
export const TAP_MAX_DISTANCE = 32;
export const TAP_MAX_MS = 350;

export function isTapAfterAll(maxDistance: number, durationMs: number): boolean {
  return maxDistance < TAP_MAX_DISTANCE && durationMs < TAP_MAX_MS;
}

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
