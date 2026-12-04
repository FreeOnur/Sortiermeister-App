"use client";
/**
 * Bereich "Algorithmen": Sortierverfahren Schritt für Schritt ansehen oder selbst üben.
 *  - Ansehen: abspielen, anhalten, vor und zurück, Tempo wählen.
 *  - Üben: Bei jedem Vergleich entscheidest du. Richtig = weiter.
 * Dazu pro Verfahren die Idee, drei Schritte und die Laufzeit in O-Notation.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Bars from "../components/Bars";
import { createTiles, type Tile } from "../lib/numbers";
import { LEARN_ALGORITHMS, type LearnAlgorithmId, type LearnStep } from "./learnSteps";

/** Feste Startreihe, damit Server und Browser dasselbe zeigen. "Neue Zahlen" mischt zufällig. */
const START: Tile[] = [31, 9, 44, 17, 3, 26, 50, 12].map((value, id) => ({ id, value }));
const IDS = Object.keys(LEARN_ALGORITHMS) as LearnAlgorithmId[];

const SPEEDS = [
  { id: "slow", label: "Langsam", ms: 1400 },
  { id: "normal", label: "Normal", ms: 800 },
  { id: "fast", label: "Schnell", ms: 250 },
] as const;

type Mode = "watch" | "practice";
type Feedback = { ok: boolean; text: string } | null;

export default function AlgorithmLab() {
  const [algoId, setAlgoId] = useState<LearnAlgorithmId>("bubble");
  const [mode, setMode] = useState<Mode>("watch");
  const [tiles, setTiles] = useState<Tile[]>(START);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]["id"]>("normal");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [mistakes, setMistakes] = useState(0);

  const algo = LEARN_ALGORITHMS[algoId];
  const steps = useMemo(() => algo.steps(tiles), [algo, tiles]);
  const step = steps[Math.min(index, steps.length - 1)];
  const atEnd = index >= steps.length - 1;
  const compareCount = steps.slice(0, index).filter((s) => s.question).length;

  /** Von vorne: bei neuem Algorithmus, neuen Zahlen oder anderem Modus */
  function restart(next?: { algo?: LearnAlgorithmId; mode?: Mode; tiles?: Tile[] }) {
    if (next?.algo) setAlgoId(next.algo);
    if (next?.mode) setMode(next.mode);
    if (next?.tiles) setTiles(next.tiles);
    setIndex(0);
    setPlaying(false);
    setFeedback(null);
    setMistakes(0);
  }

  // Abspielen: alle paar hundert Millisekunden einen Schritt weiter
  useEffect(() => {
    if (!playing || mode !== "watch") return;
    if (atEnd) {
      const t = window.setTimeout(() => setPlaying(false), 0);
      return () => window.clearTimeout(t);
    }
    const ms = SPEEDS.find((s) => s.id === speed)!.ms;
    const t = window.setTimeout(() => setIndex((i) => i + 1), ms);
    return () => window.clearTimeout(t);
  }, [playing, mode, atEnd, index, speed]);

  function answer(value: boolean) {
    if (!step.question) return;
    if (value === step.question.answer) {
      setFeedback({ ok: true, text: `Richtig. ${step.text}` });
      setIndex((i) => i + 1);
    } else {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: `Nicht ganz. ${step.text}` });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Algorithmen</h1>
        <Segmented
          label="Modus"
          value={mode}
          options={[
            { id: "watch", label: "Ansehen" },
            { id: "practice", label: "Üben" },
          ]}
          onChange={(m) => restart({ mode: m })}
        />
      </div>

      <div role="radiogroup" aria-label="Algorithmus" className="grid grid-cols-3 gap-1 rounded-tile bg-card p-1 shadow-sheet ring-1 ring-graphite/10 lg:grid-cols-6">
        {IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === algoId}
            onClick={() => restart({ algo: id })}
            className="h-12 whitespace-nowrap rounded-[9px] px-2 font-semibold text-pencil transition-colors aria-checked:bg-ink aria-checked:text-white"
          >
            {LEARN_ALGORITHMS[id].label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Bühne: Balken, Erklärung, Bedienung */}
        <section aria-label="Vorführung" className="flex flex-col gap-4 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-pencil">
            <Legend />
            <span>
              Vergleiche <b className="font-mono text-graphite tabular">{compareCount}</b>
              {mode === "practice" && (
                <>
                  {" "}· Fehler <b className={`font-mono tabular ${mistakes ? "text-redpen" : "text-graphite"}`}>{mistakes}</b>
                </>
              )}
            </span>
          </div>

          <Bars tiles={step.tiles} variant="demo" comparing={step.comparing} settled={step.settled} className="h-[clamp(180px,32svh,300px)]" />

          {mode === "watch" ? (
            <>
              <p className="min-h-8 text-xl font-bold" aria-live="polite">
                {index === 0 && !playing ? "Drück auf Abspielen." : step.text}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0 || playing}>
                  Zurück
                </Button>
                <Button
                  primary
                  onClick={() => {
                    if (atEnd) setIndex(0);
                    setPlaying((p) => !p);
                  }}
                >
                  {playing ? "Pause" : atEnd ? "Nochmal" : "Abspielen"}
                </Button>
                <Button onClick={() => setIndex((i) => i + 1)} disabled={atEnd || playing}>
                  Weiter
                </Button>
                <Button onClick={() => restart({ tiles: createTiles() })}>Neue Zahlen</Button>
                <div className="ml-auto">
                  <Segmented label="Tempo" value={speed} options={SPEEDS.map(({ id, label }) => ({ id, label }))} onChange={setSpeed} small />
                </div>
              </div>
            </>
          ) : (
            <Practice
              step={step}
              atEnd={atEnd}
              feedback={feedback}
              mistakes={mistakes}
              onAnswer={answer}
              onNext={() => {
                setFeedback(null);
                setIndex((i) => i + 1);
              }}
              onRestart={() => restart({ tiles: createTiles() })}
            />
          )}
        </section>

        {/* Kurz zum Algorithmus */}
        <aside className="flex flex-col gap-4 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
          <h2 className="text-2xl font-extrabold tracking-tight">{algo.label}</h2>
          <p className="font-semibold leading-snug">{algo.idea}</p>
          <ol className="list-decimal space-y-1 pl-5 text-pencil">
            {algo.howTo.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {[
              ["Bester Fall", algo.complexity.best],
              ["Durchschnitt", algo.complexity.average],
              ["Schlechtester", algo.complexity.worst],
              ["Speicher", algo.complexity.memory],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[9px] bg-sheet px-3 py-2">
                <dt className="text-pencil">{label}</dt>
                <dd className="font-mono font-bold">O({value})</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      <ComparisonTable current={algoId} onPick={(id) => restart({ algo: id })} />
    </div>
  );
}

/** Alle Verfahren nebeneinander, mit kurzer Erklärung der O-Notation. */
function ComparisonTable({ current, onPick }: { current: LearnAlgorithmId; onPick: (id: LearnAlgorithmId) => void }) {
  return (
    <section aria-label="Vergleich" className="flex flex-col gap-3 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-extrabold tracking-tight">Alle im Vergleich</h2>
        <p className="text-sm text-pencil">
          O(n²): doppelt so viele Zahlen, etwa 4× so viel Arbeit. O(n log n): viel weniger.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-grid text-sm text-pencil">
              <th scope="col" className="py-2 pr-3 font-normal">Algorithmus</th>
              <th scope="col" className="py-2 pr-3 font-normal">Bester Fall</th>
              <th scope="col" className="py-2 pr-3 font-normal">Durchschnitt</th>
              <th scope="col" className="py-2 pr-3 font-normal">Schlechtester</th>
              <th scope="col" className="py-2 font-normal">Speicher</th>
            </tr>
          </thead>
          <tbody className="font-mono text-sm">
            {IDS.map((id) => {
              const { label, complexity: c } = LEARN_ALGORITHMS[id];
              const fast = (v: string) => (v.includes("log") || v === "n" || v === "1" ? "text-ink" : "text-redpen");
              return (
                <tr key={id} className={`border-b border-grid last:border-b-0 ${id === current ? "bg-ink/[0.05]" : ""}`}>
                  <th scope="row" className="py-1 pr-3 font-sans font-semibold">
                    <button type="button" onClick={() => onPick(id)} className="h-10 text-left">
                      {label}
                    </button>
                  </th>
                  {[c.best, c.average, c.worst].map((v, i) => (
                    <td key={i} className={`py-1 pr-3 ${fast(v)}`}>O({v})</td>
                  ))}
                  <td className="py-1 text-pencil">O({c.memory})</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Practice({
  step,
  atEnd,
  feedback,
  mistakes,
  onAnswer,
  onNext,
  onRestart,
}: {
  step: LearnStep;
  atEnd: boolean;
  feedback: Feedback;
  mistakes: number;
  onAnswer: (value: boolean) => void;
  onNext: () => void;
  onRestart: () => void;
}) {
  if (atEnd) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xl font-bold">
          {mistakes === 0 ? "Perfekt, kein Fehler!" : `Geschafft, ${mistakes} ${mistakes === 1 ? "Fehler" : "Fehler"}.`}
        </p>
        <Button primary onClick={onRestart}>
          Neue Zahlen
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className={`min-h-6 text-sm ${feedback ? (feedback.ok ? "text-ink" : "text-redpen") : "text-pencil"}`} aria-live="polite">
        {feedback?.text ?? "Die roten Balken sind dran."}
      </p>
      <p className="text-xl font-bold">{step.question?.prompt ?? step.text}</p>
      {step.question ? (
        <div className="grid grid-cols-2 gap-3">
          <Button primary big onClick={() => onAnswer(true)}>
            {step.question.yes}
          </Button>
          <Button big onClick={() => onAnswer(false)}>
            {step.question.no}
          </Button>
        </div>
      ) : (
        <div>
          <Button primary big onClick={onNext}>
            Weiter
          </Button>
        </div>
      )}
    </div>
  );
}

function Legend() {
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1" aria-hidden="true">
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-redpen" /> dran
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm border-2 border-ink/50 bg-ink/10" /> fertig
      </span>
    </span>
  );
}

function Button({
  children,
  onClick,
  disabled,
  primary,
  big,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  big?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${big ? "h-16 text-lg" : "h-12"} rounded-tile px-5 font-bold transition-[transform,opacity] active:scale-[0.97] disabled:opacity-35 disabled:active:scale-100 ${
        primary ? "bg-ink text-white" : "bg-card text-graphite ring-1 ring-graphite/15"
      }`}
    >
      {children}
    </button>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  small,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
  small?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid w-fit gap-1 rounded-tile bg-card p-1 shadow-sheet ring-1 ring-graphite/10"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          onClick={() => onChange(o.id)}
          className={`${small ? "h-10 px-3 text-sm" : "h-11 px-5"} whitespace-nowrap rounded-[9px] font-semibold text-pencil transition-colors aria-checked:bg-ink aria-checked:text-white`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
