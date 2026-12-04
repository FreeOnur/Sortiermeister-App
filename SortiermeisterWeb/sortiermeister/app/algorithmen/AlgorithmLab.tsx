"use client";
/**
 * Bereich "Algorithmen": Sortierverfahren Schritt für Schritt ansehen oder selbst üben.
 *  - Ansehen: abspielen, anhalten, vor und zurück, Tempo wählen.
 *  - Üben: Bei jedem Vergleich entscheidest du (z. B. "Tauschen?"). Richtig = weiter.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Bars from "../components/Bars";
import { createTiles, type Tile } from "../lib/numbers";
import { LEARN_ALGORITHMS, type LearnAlgorithmId, type LearnStep } from "./learnSteps";

/** Feste Startreihe, damit Server und Browser dasselbe zeigen. "Neue Zahlen" mischt zufällig. */
const START: Tile[] = [31, 9, 44, 17, 3, 26, 50, 12].map((value, id) => ({ id, value }));

const SPEEDS = [
  { id: "slow", label: "Langsam", ms: 1400 },
  { id: "normal", label: "Normal", ms: 800 },
  { id: "fast", label: "Schnell", ms: 300 },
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
  const compareCount = steps.slice(0, index + 1).filter((s) => s.question).length;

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
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Algorithmen</h1>
          <p className="text-lg text-pencil">Schau dir an, wie Computer sortieren, oder probier es selbst.</p>
        </div>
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

      <Segmented
        label="Algorithmus"
        value={algoId}
        options={(Object.keys(LEARN_ALGORITHMS) as LearnAlgorithmId[]).map((id) => ({ id, label: LEARN_ALGORITHMS[id].label }))}
        onChange={(id) => restart({ algo: id })}
        wide
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Bühne: Balken, Erklärung, Bedienung */}
        <section aria-label="Vorführung" className="flex flex-col gap-5 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-pencil">
            <span>
              Schritt <b className="font-mono text-graphite tabular">{index + 1}</b> von{" "}
              <span className="font-mono tabular">{steps.length}</span>
            </span>
            <span>
              Vergleiche: <b className="font-mono text-graphite tabular">{compareCount}</b>
              {mode === "practice" && (
                <>
                  {" "}· Fehler: <b className={`font-mono tabular ${mistakes ? "text-redpen" : "text-graphite"}`}>{mistakes}</b>
                </>
              )}
            </span>
          </div>

          <Bars tiles={step.tiles} variant="demo" comparing={step.comparing} settled={step.settled} className="h-[clamp(180px,32svh,300px)]" />

          <Legend />

          {mode === "watch" ? (
            <>
              <p className="min-h-14 text-lg font-semibold leading-snug" aria-live="polite">
                {step.text}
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
                  {playing ? "Pause" : atEnd ? "Nochmal abspielen" : "Abspielen"}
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

        {/* Erklärung zum Algorithmus */}
        <aside className="flex flex-col gap-4 rounded-tile bg-card p-5 leading-relaxed shadow-sheet ring-1 ring-graphite/5 sm:p-6">
          <h2 className="text-2xl font-extrabold tracking-tight">{algo.label}</h2>
          <p className="font-semibold">{algo.idea}</p>
          <p className="text-pencil">{algo.everyday}</p>
          <ol className="list-decimal space-y-1.5 pl-5">
            {algo.howTo.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <p className="rounded-tile bg-sheet p-3 text-sm text-pencil">{algo.goodToKnow}</p>
        </aside>
      </div>
    </div>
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
      <div className="flex flex-col gap-4">
        <p className="text-lg font-semibold">
          {mistakes === 0 ? "Perfekt, ohne einen Fehler!" : `Geschafft, mit ${mistakes} ${mistakes === 1 ? "Fehler" : "Fehlern"}.`}{" "}
          {step.text}
        </p>
        <div>
          <Button primary onClick={onRestart}>
            Mit neuen Zahlen üben
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p
        className={`min-h-7 text-base ${feedback ? (feedback.ok ? "text-ink" : "text-redpen") : "text-pencil"}`}
        aria-live="polite"
      >
        {feedback?.text ?? "Die zwei roten Balken sind dran. Was passiert jetzt?"}
      </p>
      {step.question ? (
        <>
          <p className="text-xl font-bold">{step.question.prompt}</p>
          <div className="grid grid-cols-2 gap-3">
            <Button primary big onClick={() => onAnswer(true)}>
              {step.question.yes}
            </Button>
            <Button big onClick={() => onAnswer(false)}>
              {step.question.no}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xl font-bold">{step.text}</p>
          <div>
            <Button primary big onClick={onNext}>
              Weiter
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-pencil" aria-hidden="true">
      <span className="flex items-center gap-2">
        <span className="size-3 rounded-sm bg-redpen" /> wird gerade verglichen
      </span>
      <span className="flex items-center gap-2">
        <span className="size-3 rounded-sm border-2 border-ink/50 bg-ink/10" /> schon sortiert
      </span>
    </div>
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
  wide,
  small,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
  wide?: boolean;
  small?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid gap-1 rounded-tile bg-card p-1 shadow-sheet ring-1 ring-graphite/10 ${wide ? "w-full sm:w-fit" : "w-fit"}`}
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
