"use client";
/**
 * Bereich "Algorithmen", gedacht für Schülerinnen und Schüler ab ca. 10 Jahren.
 *  - Ansehen:     ein Verfahren Schritt für Schritt, abspielen, vor und zurück.
 *  - Vergleichen: mehrere Verfahren mit denselben Zahlen gleichzeitig. Wer ist zuerst fertig?
 *  - Üben:        bei jedem Vergleich tippst du die kleinere Zahl an. Mehr nicht.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Bars from "../components/Bars";
import { createTiles, type Tile } from "../lib/numbers";
import { LEARN_ALGORITHMS, type LearnAlgorithmId, type LearnStep } from "./learnSteps";
import { IconBack, IconCheck, IconForward, IconPause, IconPlay, IconRestart, IconShuffle } from "./icons";

/** Feste Startreihe, damit Server und Browser dasselbe zeigen. Mischen ist zufällig. */
const START: Tile[] = [31, 9, 44, 17, 3, 26, 50, 12].map((value, id) => ({ id, value }));
const IDS = Object.keys(LEARN_ALGORITHMS) as LearnAlgorithmId[];

const SPEEDS = [
  { id: "slow", emoji: "🐢", label: "Langsam", ms: 1400 },
  { id: "normal", emoji: "🐇", label: "Normal", ms: 700 },
  { id: "fast", emoji: "🐆", label: "Schnell", ms: 200 },
] as const;
type SpeedId = (typeof SPEEDS)[number]["id"];

type Mode = "watch" | "race" | "practice";
const MODES: { id: Mode; label: string }[] = [
  { id: "watch", label: "Ansehen" },
  { id: "race", label: "Vergleichen" },
  { id: "practice", label: "Üben" },
];

/** Wie viele Vergleiche bis zu diesem Schritt (ohne ihn) */
const comparesBefore = (steps: LearnStep[], index: number) => steps.slice(0, index).filter((s) => s.question).length;

export default function AlgorithmLab() {
  const [mode, setMode] = useState<Mode>("watch");
  const [algoId, setAlgoId] = useState<LearnAlgorithmId>("bubble");
  const [raceIds, setRaceIds] = useState<LearnAlgorithmId[]>(["bubble", "quick", "merge"]);
  const [tiles, setTiles] = useState<Tile[]>(START);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedId>("normal");

  const shownIds = mode === "race" ? raceIds : [algoId];
  const allSteps = useMemo(
    () => Object.fromEntries(IDS.map((id) => [id, LEARN_ALGORITHMS[id].steps(tiles)])) as Record<LearnAlgorithmId, LearnStep[]>,
    [tiles],
  );
  const lastIndex = Math.max(...shownIds.map((id) => allSteps[id].length - 1));
  const atEnd = index >= lastIndex;

  function reset() {
    setIndex(0);
    setPlaying(false);
  }

  // Abspielen: alle paar hundert Millisekunden einen Schritt weiter
  useEffect(() => {
    if (!playing || mode === "practice") return;
    if (atEnd) {
      const t = window.setTimeout(() => setPlaying(false), 0);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setIndex((i) => i + 1), SPEEDS.find((s) => s.id === speed)!.ms);
    return () => window.clearTimeout(t);
  }, [playing, mode, atEnd, index, speed]);

  const controls = (
    <Controls
      index={index}
      atEnd={atEnd}
      playing={playing}
      speed={speed}
      onBack={() => setIndex((i) => Math.max(0, i - 1))}
      onPlay={() => {
        if (atEnd) setIndex(0);
        setPlaying((p) => !p);
      }}
      onForward={() => setIndex((i) => Math.min(lastIndex, i + 1))}
      onShuffle={() => {
        setTiles(createTiles());
        reset();
      }}
      onSpeed={setSpeed}
    />
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Algorithmen</h1>
        <Segmented
          label="Modus"
          value={mode}
          options={MODES}
          onChange={(m) => {
            setMode(m);
            reset();
          }}
        />
      </div>

      {/* Auswahl: einer (Ansehen, Üben) oder mehrere (Vergleichen) */}
      <div
        role={mode === "race" ? "group" : "radiogroup"}
        aria-label="Algorithmus"
        className="grid grid-cols-3 gap-1 rounded-tile bg-card p-1 shadow-sheet ring-1 ring-graphite/10 lg:grid-cols-6"
      >
        {IDS.map((id) => {
          const on = shownIds.includes(id);
          return (
            <button
              key={id}
              type="button"
              role={mode === "race" ? "checkbox" : "radio"}
              aria-checked={on}
              onClick={() => {
                if (mode === "race") {
                  // mindestens zwei bleiben ausgewählt
                  setRaceIds((ids) => (on ? (ids.length > 2 ? ids.filter((x) => x !== id) : ids) : IDS.filter((x) => ids.includes(x) || x === id)));
                } else setAlgoId(id);
                reset();
              }}
              className="flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-2 font-semibold text-pencil transition-colors aria-checked:bg-ink aria-checked:text-white"
            >
              {mode === "race" && on && <IconCheck />}
              {LEARN_ALGORITHMS[id].label}
            </button>
          );
        })}
      </div>

      {mode === "race" ? (
        <RaceView ids={raceIds} allSteps={allSteps} index={index} controls={controls} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-label="Vorführung" className="flex flex-col gap-4 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
            {mode === "watch" ? (
              <WatchView steps={allSteps[algoId]} index={index} controls={controls} />
            ) : (
              <PracticeView
                key={`${algoId}-${tiles.map((t) => t.value).join()}`}
                steps={allSteps[algoId]}
                onShuffle={() => setTiles(createTiles())}
              />
            )}
          </section>
          <AlgorithmInfo id={algoId} />
        </div>
      )}

      <ComparisonTable current={mode === "race" ? raceIds : [algoId]} />
    </div>
  );
}

function WatchView({ steps, index, controls }: { steps: LearnStep[]; index: number; controls: ReactNode }) {
  const step = steps[Math.min(index, steps.length - 1)];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-pencil">
        <Legend />
        <span>
          Vergleiche <b className="font-mono text-graphite tabular">{comparesBefore(steps, index)}</b>
        </span>
      </div>
      <Bars tiles={step.tiles} variant="demo" comparing={step.comparing} settled={step.settled} className="h-[clamp(180px,32svh,300px)]" />
      <p className="min-h-8 text-xl font-bold" aria-live="polite">
        {index === 0 ? "Drück auf ▶" : step.text}
      </p>
      {controls}
    </>
  );
}

/** Mehrere Verfahren gleichzeitig. Jeder Takt = ein Schritt für alle. */
function RaceView({
  ids,
  allSteps,
  index,
  controls,
}: {
  ids: LearnAlgorithmId[];
  allSteps: Record<LearnAlgorithmId, LearnStep[]>;
  index: number;
  controls: ReactNode;
}) {
  // Platz nach Anzahl Schritte (weniger = früher fertig)
  const lengths = ids.map((id) => allSteps[id].length);
  const rank = (id: LearnAlgorithmId) => 1 + lengths.filter((l) => l < allSteps[id].length).length;

  return (
    <section aria-label="Vergleich" className="flex flex-col gap-4 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
      <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
        {ids.map((id) => {
          const steps = allSteps[id];
          const done = index >= steps.length - 1;
          const step = steps[Math.min(index, steps.length - 1)];
          return (
            <div key={id} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-extrabold">{LEARN_ALGORITHMS[id].label}</span>
                <span className="text-sm text-pencil">
                  {done ? (
                    <b className={rank(id) === 1 ? "text-ink" : "text-graphite"}>
                      {rank(id) === 1 ? "🏆 " : ""}Platz {rank(id)}
                    </b>
                  ) : (
                    <>
                      Vergleiche <b className="font-mono text-graphite tabular">{comparesBefore(steps, index)}</b>
                    </>
                  )}
                </span>
              </div>
              <Bars tiles={step.tiles} variant="demo" comparing={step.comparing} settled={step.settled} className="h-28 sm:h-32" />
            </div>
          );
        })}
      </div>
      {controls}
    </section>
  );
}

/**
 * Üben, ganz einfach: Zwei Zahlen sind rot. Tipp die kleinere an.
 * Schritte ohne Vergleich (z. B. "kommt nach vorne") laufen von selbst weiter.
 */
function PracticeView({ steps, onShuffle }: { steps: LearnStep[]; onShuffle: () => void }) {
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [right, setRight] = useState(0);
  const step = steps[Math.min(index, steps.length - 1)];
  const atEnd = index >= steps.length - 1;
  const isCompare = Boolean(step.question && step.comparing);

  // Kein Vergleich: kurz zeigen, dann von selbst weiter
  useEffect(() => {
    if (atEnd || isCompare) return;
    const t = window.setTimeout(() => setIndex((i) => i + 1), 900);
    return () => window.clearTimeout(t);
  }, [atEnd, isCompare, index]);

  if (atEnd) {
    return (
      <>
        <Bars tiles={step.tiles} variant="demo" settled={step.settled} className="h-[clamp(160px,28svh,260px)]" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-2xl font-extrabold">
            {mistakes === 0 ? "⭐ Perfekt, kein Fehler!" : `Geschafft! ${right} richtig, ${mistakes} falsch.`}
          </p>
          <IconButton label="Neue Zahlen" onClick={onShuffle} primary>
            <IconShuffle />
          </IconButton>
        </div>
      </>
    );
  }

  const [a, b] = step.comparing ?? [0, 0];
  const values = [step.tiles[a].value, step.tiles[b].value];
  const smaller = Math.min(...values);

  function pick(value: number) {
    if (value === smaller) {
      setRight((r) => r + 1);
      setWrong(null);
      setIndex((i) => i + 1);
    } else {
      setMistakes((m) => m + 1);
      setWrong(value);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between text-sm text-pencil">
        <span>
          ✓ <b className="text-ink">{right}</b> · ✗ <b className={mistakes ? "text-redpen" : "text-graphite"}>{mistakes}</b>
        </span>
        <IconButton label="Neue Zahlen" onClick={onShuffle}>
          <IconShuffle />
        </IconButton>
      </div>
      <Bars tiles={step.tiles} variant="demo" comparing={step.comparing} settled={step.settled} className="h-[clamp(160px,28svh,260px)]" />
      {isCompare ? (
        <>
          <p className="text-2xl font-extrabold" aria-live="polite">
            {wrong !== null ? <span className="text-redpen">Nein, {smaller} ist kleiner. Nochmal!</span> : "Welche Zahl ist kleiner?"}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {values.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => pick(v)}
                className={`h-20 rounded-tile font-mono text-4xl font-bold transition-transform active:scale-[0.96] ${
                  wrong === v ? "bg-redpen/10 text-redpen ring-2 ring-redpen" : "bg-card text-graphite ring-2 ring-redpen/40"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-2xl font-extrabold text-ink" aria-live="polite">
          {step.text}
        </p>
      )}
    </>
  );
}

function AlgorithmInfo({ id }: { id: LearnAlgorithmId }) {
  const algo = LEARN_ALGORITHMS[id];
  return (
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
  );
}

/** Alle Verfahren nebeneinander, mit kurzer Erklärung der O-Notation. */
function ComparisonTable({ current }: { current: LearnAlgorithmId[] }) {
  return (
    <section aria-label="O-Notation" className="flex flex-col gap-3 rounded-tile bg-card p-5 shadow-sheet ring-1 ring-graphite/5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-extrabold tracking-tight">Wie schnell bei vielen Zahlen?</h2>
        <p className="text-sm text-pencil">
          <span className="text-redpen">O(n²)</span>: doppelt so viele Zahlen, 4× so viel Arbeit.{" "}
          <span className="text-ink">O(n log n)</span>: viel weniger.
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
              const color = (v: string) => (v.includes("log") || v === "n" || v === "1" ? "text-ink" : "text-redpen");
              return (
                <tr key={id} className={`border-b border-grid last:border-b-0 ${current.includes(id) ? "bg-ink/[0.05]" : ""}`}>
                  <th scope="row" className="py-2.5 pr-3 font-sans font-semibold">{label}</th>
                  {[c.best, c.average, c.worst].map((v, i) => (
                    <td key={i} className={`py-2.5 pr-3 ${color(v)}`}>O({v})</td>
                  ))}
                  <td className="py-2.5 text-pencil">O({c.memory})</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Controls({
  index,
  atEnd,
  playing,
  speed,
  onBack,
  onPlay,
  onForward,
  onShuffle,
  onSpeed,
}: {
  index: number;
  atEnd: boolean;
  playing: boolean;
  speed: SpeedId;
  onBack: () => void;
  onPlay: () => void;
  onForward: () => void;
  onShuffle: () => void;
  onSpeed: (s: SpeedId) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <IconButton label="Zurück" onClick={onBack} disabled={index === 0 || playing}>
        <IconBack />
      </IconButton>
      <IconButton label={playing ? "Pause" : atEnd ? "Nochmal" : "Abspielen"} onClick={onPlay} primary wide>
        {playing ? <IconPause /> : atEnd ? <IconRestart /> : <IconPlay />}
      </IconButton>
      <IconButton label="Weiter" onClick={onForward} disabled={atEnd || playing}>
        <IconForward />
      </IconButton>
      <IconButton label="Neue Zahlen" onClick={onShuffle}>
        <IconShuffle />
      </IconButton>
      <div role="radiogroup" aria-label="Tempo" className="ml-auto flex gap-1 rounded-tile bg-sheet p-1 ring-1 ring-graphite/10">
        {SPEEDS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={s.id === speed}
            aria-label={s.label}
            title={s.label}
            onClick={() => onSpeed(s.id)}
            className="flex size-12 items-center justify-center rounded-[9px] text-2xl opacity-45 transition-[opacity,background-color] aria-checked:bg-card aria-checked:opacity-100 aria-checked:shadow-sm"
          >
            {s.emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
  primary,
  wide,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-14 ${wide ? "w-20" : "w-14"} items-center justify-center rounded-tile transition-[transform,opacity] active:scale-[0.94] disabled:opacity-30 disabled:active:scale-100 ${
        primary ? "bg-ink text-white" : "bg-card text-graphite ring-1 ring-graphite/15"
      }`}
    >
      {children}
    </button>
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

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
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
          className="h-11 whitespace-nowrap rounded-[9px] px-4 font-semibold text-pencil transition-colors aria-checked:bg-ink aria-checked:text-white"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
