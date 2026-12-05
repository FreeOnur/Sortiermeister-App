"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { formatDuration } from "../../lib/time";
import { DIFFICULTIES, type Difficulty, type DifficultyId } from "../../lib/difficulty";
import { useSession } from "../../contexts/SessionContext";

export type SaveState = "idle" | "saving" | "saved" | "error";

/** Ergebnis nach einer Runde: gewonnen (mit Zeit) oder verloren. */
export default function ResultDialog({
  won,
  timeMs,
  moves,
  difficulty,
  saveState,
  saveError,
  onAgain,
  onDifficulty,
}: {
  won: boolean;
  timeMs: number | null;
  moves: number;
  difficulty: Difficulty;
  saveState: SaveState;
  /** Grund, warum nicht gespeichert wurde (vom Server) */
  saveError?: string;
  onAgain: () => void;
  onDifficulty: (id: DifficultyId) => void;
}) {
  const { clearSession } = useSession();
  const againRef = useRef<HTMLButtonElement>(null);
  useEffect(() => againRef.current?.focus(), []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-graphite/40 p-4 backdrop-blur-[2px] sm:items-center" role="presentation">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        initial={{ y: 40, opacity: 0, rotate: won ? -1.5 : 1.5 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className={`w-full max-w-md rounded-tile bg-card p-7 shadow-sheet ring-1 ring-graphite/10 border-t-[6px] ${won ? "border-ink" : "border-redpen"}`}
      >
        <p className="text-sm text-pencil">{difficulty.label}</p>
        <h2 id="result-title" className={`mt-1 text-4xl font-extrabold tracking-tight ${won ? "text-graphite" : "text-redpen"}`}>
          {won ? "Gewonnen." : "Der Bot war schneller."}
        </h2>

        {won && timeMs !== null ? (
          <table className="mt-6 w-full">
            <tbody>
              <tr className="border-b-2 border-grid">
                <th scope="row" className="py-2 text-left font-normal text-pencil">Deine Zeit</th>
                <td className="py-2 text-right font-mono text-3xl font-bold text-ink tabular">
                  <span className="marker">{formatDuration(timeMs)}</span>
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-2 text-left font-normal text-pencil">Züge</th>
                <td className="py-2 text-right font-mono text-lg tabular">{moves}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <p className="mt-3 text-pencil">Tipp: Erst die kleinste Zahl nach links.</p>
        )}

        {won && (
          <p className="mt-2 min-h-5 text-sm text-pencil" role="status">
            {saveState === "saving" && "Wird gespeichert"}
            {saveState === "saved" && `Steht jetzt in der Bestenliste ${difficulty.label}`}
            {saveState === "error" && `Nicht gespeichert: ${saveError || "Bestenliste nicht erreichbar"}`}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <button
            ref={againRef}
            type="button"
            onClick={onAgain}
            className="h-14 rounded-tile bg-ink text-lg font-bold text-white transition-transform active:scale-[0.98]"
          >
            Nochmal spielen
          </button>
          <div role="radiogroup" aria-label="Stufe" className="grid grid-cols-4 gap-1 rounded-tile bg-sheet p-1 ring-1 ring-graphite/10">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={d.id === difficulty.id}
                onClick={() => (d.id === difficulty.id ? onAgain() : onDifficulty(d.id))}
                className="h-11 rounded-[9px] px-1 text-sm font-semibold text-pencil transition-colors aria-checked:bg-card aria-checked:text-ink aria-checked:shadow-sm"
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/leaderboard?stufe=${difficulty.id}`} className="flex h-12 items-center justify-center rounded-tile font-semibold ring-1 ring-graphite/15 transition-transform active:scale-[0.98]">
              Bestenliste
            </Link>
            {/* Neuer Spieler: Name und Foto-Antwort vergessen, damit die nächste Person neu gefragt wird */}
            <Link href="/" onClick={clearSession} className="flex h-12 items-center justify-center rounded-tile font-semibold ring-1 ring-graphite/15 transition-transform active:scale-[0.98]">
              Neuer Spieler
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
