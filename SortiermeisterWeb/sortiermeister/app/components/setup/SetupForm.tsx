"use client";
/**
 * Startseite: Name, Algorithmus und Schwierigkeit wählen, dann ab ins Spiel.
 * Beim Start fragt ein Popup nach den Fotos. Spielen nur mit Ja; bei Nein bleibt man auf der Startseite.
 * Die Entscheidung wird mit Name und Zeit gespeichert (POST /api/consent).
 * Die Auswahl wird in der Session gespeichert (siehe contexts/SessionContext.tsx).
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "../../contexts/SessionContext";
import { ALGORITHMS, type AlgorithmId } from "../../game/algorithms";
import { DEFAULT_DIFFICULTY, DIFFICULTIES, type DifficultyId } from "../../lib/difficulty";
import { sendPhotoConsent } from "../../lib/api/consent";
import ConsentDialog from "./ConsentDialog";

/** botAlgorithms: was im Admin-Panel erlaubt ist. Nur einer = keine Auswahl anzeigen. */
export default function SetupForm({ botAlgorithms }: { botAlgorithms: AlgorithmId[] }) {
  const router = useRouter();
  const { session, ready, setSession } = useSession();

  // Bei "Schwierigkeit ändern" kommt man hierher zurück: alte Werte vorausfüllen
  const [nameDraft, setName] = useState<string | null>(null);
  const [algorithmDraft, setAlgorithm] = useState<AlgorithmId | null>(null);
  const [difficultyDraft, setDifficulty] = useState<DifficultyId | null>(null);
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = nameDraft ?? session?.playerName ?? "";
  const wanted = algorithmDraft ?? session?.algorithm;
  // Im Admin-Panel abgeschaltet? Dann den ersten erlaubten nehmen.
  const algorithm = wanted && botAlgorithms.includes(wanted) ? wanted : botAlgorithms[0];
  const difficulty = difficultyDraft ?? session?.difficulty ?? DEFAULT_DIFFICULTY;

  const trimmed = name.trim();
  // Gleicher Name hat in dieser Session schon Ja gesagt ("Stufe ändern"): nicht nochmal fragen.
  const alreadyAgreed = session?.playerName === trimmed && session.photoConsent;

  function start() {
    setSession({ playerName: trimmed, algorithm, difficulty, photoConsent: true });
    router.push("/game");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed) return;
    if (alreadyAgreed) start();
    else {
      setDeclined(false);
      setFailed(false);
      setAsking(true);
    }
  }

  async function answer(given: boolean) {
    setSending(true);
    setFailed(false);
    try {
      // Auch ein Nein wird gespeichert (Nachweis). Ohne gespeichertes Ja kein Spiel.
      await sendPhotoConsent(trimmed, given);
    } catch {
      setSending(false);
      setFailed(true);
      return;
    }
    setSending(false);
    if (given) start();
    else setDeclined(true);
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
              className="group flex min-h-16 cursor-pointer flex-col justify-center gap-2 rounded-tile border border-graphite/12 bg-card p-4 transition-[colors,transform] active:scale-[0.98] has-[:checked]:border-ink has-[:checked]:bg-ink/[0.05] has-[:checked]:ring-1 has-[:checked]:ring-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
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
            </label>
          ))}
        </div>
      </fieldset>

      {botAlgorithms.length > 1 && (
      <fieldset className="flex flex-col">
        <legend className="mb-2 font-semibold">Der Bot sortiert mit</legend>
        <div className="grid grid-cols-2 gap-1 rounded-tile bg-sheet p-1 ring-1 ring-graphite/10 sm:grid-cols-3">
          {botAlgorithms.map((id) => (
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
      )}

      <button
        type="submit"
        disabled={!trimmed}
        className="h-14 rounded-tile bg-ink text-lg font-bold text-white transition-[transform,opacity] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
      >
        {trimmed ? `Spiel starten als ${trimmed}` : "Erst Namen eingeben"}
      </button>

      {asking && <ConsentDialog name={trimmed} busy={sending} declined={declined} failed={failed} onAnswer={answer} onCancel={() => setAsking(false)} />}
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
