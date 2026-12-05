"use client";
/**
 * Bestenliste mit einem Tab pro Schwierigkeit. Lädt alle 5 Sekunden neu,
 * damit neue Rekorde von anderen Spielern ohne Neuladen auftauchen.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { DIFFICULTIES, difficultyFromApi, getDifficulty, type DifficultyId } from "../../lib/difficulty";
import { getTopRecords, type WinnerRecord } from "../../lib/api/winnerRecords";
import { formatDuration, parseTimeSpan } from "../../lib/time";

const REFRESH_MS = 5000;
const LIMIT = 10;

type LoadState = { status: "loading" } | { status: "error" } | { status: "ok"; records: WinnerRecord[] };

export default function Leaderboard({ difficulty }: { difficulty?: DifficultyId }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [loadedFor, setLoadedFor] = useState(difficulty);

  // Anderer Tab gewählt: alte Liste nicht stehen lassen
  if (loadedFor !== difficulty) {
    setLoadedFor(difficulty);
    setState({ status: "loading" });
  }

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getTopRecords({ limit: LIMIT, difficulty: difficulty ? getDifficulty(difficulty).api : undefined })
        .then((records) => !cancelled && setState({ status: "ok", records }))
        .catch(() => !cancelled && setState((s) => (s.status === "ok" ? s : { status: "error" })));
    load();
    const interval = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [difficulty]);

  const tabs = [{ id: undefined, label: "Alle" }, ...DIFFICULTIES.map((d) => ({ id: d.id, label: d.label }))];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Bestenliste</h1>

      <nav aria-label="Schwierigkeit">
        <ul className="grid grid-cols-3 gap-1 rounded-tile bg-card p-1 shadow-sheet ring-1 ring-graphite/10 sm:flex">
          {tabs.map((tab) => {
            const active = tab.id === difficulty;
            return (
              <li key={tab.label}>
                <Link
                  href={tab.id ? `/leaderboard?stufe=${tab.id}` : "/leaderboard"}
                  aria-current={active ? "page" : undefined}
                  className="flex h-11 items-center justify-center whitespace-nowrap rounded-[4px] px-4 font-semibold text-pencil transition-colors hover:text-graphite aria-[current=page]:bg-ink aria-[current=page]:text-white"
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {state.status === "loading" && <p className="text-pencil">Lädt</p>}
      {state.status === "error" && (
        <p className="rounded-tile border-l-4 border-redpen bg-card p-5 shadow-sheet">
          Die Bestenliste ist gerade nicht erreichbar. Läuft die RestAPI? (siehe README)
        </p>
      )}
      {state.status === "ok" && <RecordsTable records={state.records} showDifficulty={!difficulty} difficulty={difficulty} />}
    </div>
  );
}

function RecordsTable({ records, showDifficulty, difficulty }: { records: WinnerRecord[]; showDifficulty: boolean; difficulty?: DifficultyId }) {
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/10">
        <p className="text-lg">Noch keine Zeit auf dieser Stufe.</p>
        <Link href="/" className="flex h-12 items-center rounded-tile bg-ink px-5 font-bold text-white">
          {difficulty ? `${getDifficulty(difficulty).label} spielen` : "Spielen"}
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-tile bg-card shadow-sheet ring-1 ring-graphite/10">
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b-2 border-grid text-left text-sm text-pencil">
          <th scope="col" className="w-16 py-3 pl-4 font-normal sm:pl-6">Platz</th>
          <th scope="col" className="py-3 font-normal">Name</th>
          {showDifficulty && <th scope="col" className="hidden py-3 font-normal sm:table-cell">Stufe</th>}
          <th scope="col" className="py-3 pr-4 text-right font-normal sm:pr-4">Zeit</th>
          <th scope="col" className="hidden py-3 pr-6 text-right font-normal sm:table-cell">Datum</th>
        </tr>
      </thead>
      <tbody>
        {records.map((record, index) => {
          const ms = parseTimeSpan(record.time);
          const first = index === 0;
          return (
            <tr key={record.id} className="border-b border-grid last:border-b-0">
              <td className={`py-4 pl-4 font-mono text-lg font-bold tabular sm:pl-6 ${first ? "text-ink" : "text-pencil"}`}>{index + 1}</td>
              <td className={`py-4 pr-4 leading-tight [overflow-wrap:anywhere] ${first ? "text-xl font-bold" : "text-lg"}`}>{record.name}</td>
              {showDifficulty && (
                <td className="hidden py-4 text-sm text-pencil sm:table-cell">
                  {difficultyFromApi(record.difficulty)?.label ?? "ohne Stufe"}
                </td>
              )}
              <td className={`py-4 pr-4 text-right font-mono tabular ${first ? "text-xl font-bold text-ink" : "text-lg"}`}>
                <span className={first ? "marker" : ""}>{Number.isNaN(ms) ? record.time : formatDuration(ms)}</span>
              </td>
              <td className="hidden py-4 pr-6 text-right font-mono text-sm text-pencil tabular sm:table-cell">
                {new Date(record.achievedAt).toLocaleDateString("de-AT")}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
}
