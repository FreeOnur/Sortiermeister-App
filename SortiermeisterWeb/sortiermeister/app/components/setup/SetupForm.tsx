"use client";
/**
 * Startseite: Name, Algorithmus und Schwierigkeit wählen, dann ab ins Spiel.
 * Vorher MUSS man bei den Fotos Ja oder Nein wählen (nichts ist vorausgewählt).
 * Die Entscheidung wird mit Name und Zeit gespeichert (POST /api/consent).
 * Die Auswahl wird in der Session gespeichert (siehe contexts/SessionContext.tsx).
 */
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "../../contexts/SessionContext";
import { ALGORITHMS, type AlgorithmId } from "../../game/algorithms";
import { DEFAULT_DIFFICULTY, DIFFICULTIES, formatBotStep, type DifficultyId } from "../../lib/difficulty";
import { PHOTO_CONSENT_SHORT } from "../../lib/photoConsent";
import { sendPhotoConsent } from "../../lib/api/consent";

export default function SetupForm() {
  const router = useRouter();
  const { session, ready, setSession } = useSession();

  // Bei "Schwierigkeit ändern" kommt man hierher zurück: alte Werte vorausfüllen
  const [nameDraft, setName] = useState<string | null>(null);
  const [algorithmDraft, setAlgorithm] = useState<AlgorithmId | null>(null);
  const [difficultyDraft, setDifficulty] = useState<DifficultyId | null>(null);
  const [consentDraft, setConsent] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const name = nameDraft ?? session?.playerName ?? "";
  const algorithm = algorithmDraft ?? session?.algorithm ?? "bubble";
  const difficulty = difficultyDraft ?? session?.difficulty ?? DEFAULT_DIFFICULTY;

  const trimmed = name.trim();
  // Gleicher Name wie in der letzten Runde: dessen Entscheidung übernehmen. Neuer Name: neu fragen.
  const consent = consentDraft ?? (session && session.playerName === trimmed ? session.photoConsent : null);
  const canStart = Boolean(trimmed) && consent !== null && !sending;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed || consent === null || sending) return;
    setSending(true);
    try {
      await sendPhotoConsent(trimmed, consent);
    } catch {
      // Speichern fehlgeschlagen (z. B. API aus): Spielen geht trotzdem.
      // Für Fotos zählt dann nur eine Entscheidung, die wirklich gespeichert wurde.
    }
    setSession({ playerName: trimmed, algorithm, difficulty, photoConsent: consent });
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
          onChange={(e) => {
            setName(e.target.value);
            setConsent(null); // anderer Name = vielleicht andere Person: Fotos neu fragen
          }}
          maxLength={24}
          // Geteiltes Tablet: keine Namensvorschläge vom Browser, keine Autokorrektur
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="So stehst du in der Bestenliste"
          className="h-14 rounded-tile border border-graphite/15 bg-sheet px-4 text-lg text-graphite placeholder:text-pencil/70 focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-ink/20"
        />
      </div>

      <fieldset className="flex flex-col">
        <legend className="mb-2 font-semibold">Schwierigkeit</legend>
        <div className="grid grid-cols-2 gap-2">
          {DIFFICULTIES.map((d, i) => (
            <label
              key={d.id}
              className="group flex min-h-24 cursor-pointer flex-col gap-1.5 rounded-tile border border-graphite/12 bg-card p-4 transition-[colors,transform] active:scale-[0.98] has-[:checked]:border-ink has-[:checked]:bg-ink/[0.05] has-[:checked]:ring-1 has-[:checked]:ring-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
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
              className="flex h-12 cursor-pointer items-center justify-center rounded-[9px] font-semibold text-pencil transition-colors has-[:checked]:bg-card has-[:checked]:text-graphite has-[:checked]:shadow-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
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

      <fieldset className="flex flex-col">
        <legend className="mb-1 font-semibold">Fotos</legend>
        <p className="mb-3 text-sm leading-snug text-pencil">
          {PHOTO_CONSENT_SHORT}{" "}
          <Link href="/fotos" className="font-semibold text-ink underline underline-offset-2">
            Was heißt das genau?
          </Link>
        </p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: true, label: "Ja, einverstanden" },
            { value: false, label: "Nein, keine Fotos" },
          ].map((option) => (
            <label
              key={String(option.value)}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-tile border border-graphite/12 bg-card px-4 font-semibold transition-[colors,transform] active:scale-[0.98] has-[:checked]:border-ink has-[:checked]:bg-ink/[0.05] has-[:checked]:text-ink has-[:checked]:ring-1 has-[:checked]:ring-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
            >
              <input
                type="radio"
                name="photo-consent"
                required
                checked={consent === option.value}
                onChange={() => setConsent(option.value)}
                className="size-5 shrink-0 accent-ink"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={!canStart}
        className="h-14 rounded-tile bg-ink text-lg font-bold text-white transition-[transform,opacity] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
      >
        {!trimmed
          ? "Erst Namen eingeben"
          : consent === null
            ? "Erst bei Fotos Ja oder Nein wählen"
            : sending
              ? "Einen Moment"
              : `Spiel starten als ${trimmed}`}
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
