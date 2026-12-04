"use client";
import { useEffect, useRef } from "react";
import { formatDuration } from "../../lib/time";

/**
 * Laufende Zeit. Schreibt direkt in den Text (requestAnimationFrame),
 * statt 60-mal pro Sekunde React neu rendern zu lassen.
 */
export default function Stopwatch({ startedAt, finishedAt }: { startedAt: number | null; finishedAt: number | null }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (startedAt === null) {
      el.textContent = formatDuration(0);
      return;
    }
    if (finishedAt !== null) {
      el.textContent = formatDuration(finishedAt - startedAt);
      return;
    }
    let frame = requestAnimationFrame(function loop() {
      el.textContent = formatDuration(performance.now() - startedAt);
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [startedAt, finishedAt]);

  return (
    <span ref={ref} className="font-mono tabular">
      {formatDuration(0)}
    </span>
  );
}
