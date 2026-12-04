"use client";
/**
 * Startseite: Name, Algorithmus und Schwierigkeit wählen, dann ab ins Spiel.
 * Die Auswahl wird in der Session gespeichert (siehe contexts/SessionContext.tsx).
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "../../contexts/SessionContext";
import { ALGORITHMS, type AlgorithmId } from "../../game/algorithms";
import { DEFAULT_DIFFICULTY, DIFFICULTIES, formatBotStep, type DifficultyId } from "../../lib/difficulty";

export default function SetupForm() {
  const router = useRouter();
  const { session, ready, setSession } = useSession();

  // Bei "Schwierigkeit ändern" kommt man hierher zurück: alte Werte vorausfüllen
  const [nameDraft, setName] = useState<string | null>(null);
  const [algorithmDraft, setAlgorithm] = useState<AlgorithmId | null>(null);
  const [difficultyDraft, setDifficulty] = useState<DifficultyId | null>(null);
  const name = nameDraft ?? session?.playerName ?? "";
  const algorithm = algorithmDraft ?? session?.algorithm ?? "bubble";
  const difficulty = difficultyDraft ?? session?.difficulty ?? DEFAULT_DIFFICULTY;

  const trimmed = name.trim();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed) return;
    setSession({ playerName: trimmed, algorithm, difficulty });
    router.push("/game");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7" aria-busy={!ready}>
      <div className="flex flex-col gap-2">
        <label htmlFor="player-name" className="font-semibold">
          Dein Name
        </label>
        <input
          id="player-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          autoComplete="nickname"
          placeholder="So stehst du in der Bestenliste"
          className="h-14 rounded-tile border-2 border-graphite/15 bg-sheet px-4 text-lg text-graphite placeholder:text-pencil/70 focus:border-ink focus:bg-card focus:outline-none"
        />
      </div>

      <fieldset className="flex flex-col">
        <legend className="mb-2 font-semibold">Schwierigkeit</legend>
        <div className="grid grid-cols-2 gap-2">
          {DIFFICULTIES.map((d, i) => (
            <label
              key={d.id}
              className="group flex min-h-24 cursor-pointer flex-col gap-2 rounded-tile border-2 border-graphite/12 bg-card p-3.5 transition-colors hover:border-graphite/30 has-[:checked]:border-ink has-[:checked]:bg-ink/[0.06] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
            >
              <input
                type="radio"
                name="difficulty"
                value={d.id}
                checked={difficulty === d.id}
                onChange={() => setDifficulty(d.id)}
                className="sr-only"
              />
              <span className="flex items-start justify-between gap-2">
                <span className="text-lg font-extrabold leading-tight group-has-[:checked]:text-ink">{d.label}</span>
                <Meter level={i + 1} />
              </span>
              <span className="text-sm leading-snug text-pencil">{d.hint}</span>
              <span className="mt-auto whitespace-nowrap font-mono text-xs text-pencil tabular">
                Bot alle {formatBotStep(d.botStepMs)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col">
        <legend className="mb-2 font-semibold">Der Bot sortiert mit</legend>
        <div className="grid grid-cols-2 gap-1 rounded-tile bg-sheet p-1 ring-1 ring-graphite/10">
          {(Object.keys(ALGORITHMS) as AlgorithmId[]).map((id) => (
            <label
              key={id}
              className="flex h-12 cursor-pointer items-center justify-center rounded-[4px] font-semibold text-pencil transition-colors hover:text-graphite has-[:checked]:bg-card has-[:checked]:text-redpen has-[:checked]:shadow-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
            >
              <input
                type="radio"
                name="algorithm"
                value={id}
                checked={algorithm === id}
                onChange={() => setAlgorithm(id)}
                className="sr-only"
              />
              {ALGORITHMS[id].label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={!trimmed}
        className="h-14 rounded-tile bg-ink text-lg font-bold text-white shadow-[0_4px_0_0_#172d8a] transition-[transform,box-shadow,opacity] hover:-translate-y-0.5 hover:shadow-[0_6px_0_0_#172d8a] active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
      >
        {trimmed ? `Spiel starten als ${trimmed}` : "Erst Namen eingeben"}
      </button>
    </form>
  );
}

/** Vier kleine Treppenstufen, so viele gefüllt wie die Stufe schwer ist. */
function Meter({ level }: { level: number }) {
  return (
    <span className="flex items-end gap-[3px] pt-1" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`w-1.5 rounded-sm ${n <= level ? "bg-graphite/60 group-has-[:checked]:bg-ink" : "bg-graphite/12"}`}
          style={{ height: 6 + n * 3 }}
        />
      ))}
    </span>
  );
}
