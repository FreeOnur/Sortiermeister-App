"use client";
/**
 * Spielseite (Browser-Teil). Holt die Einstellungen aus der Session (ohne Session → zurück zur Startseite),
 * startet eine Runde und zeigt deine Bahn und die des Bots übereinander.
 * Die eigentliche Logik steckt in useSortRace.ts.
 *
 * dragDrop und botSpeeds kommen aus dem Admin-Panel (page.tsx liest sie auf dem Server). Bei "Nochmal spielen"
 * werden sie neu geholt, damit eine Änderung im Admin-Panel ab der nächsten Runde gilt.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useSession, type SessionData } from "../contexts/SessionContext";
import { useSortRace } from "./useSortRace";
import { ALGORITHMS } from "./algorithms";
import Bars from "../components/Bars";
import Lane from "./components/Lane";
import Stopwatch from "./components/Stopwatch";
import ResultDialog, { type SaveState } from "./components/ResultDialog";
import { getDifficulty, type DifficultyId } from "../lib/difficulty";
import { countInPlace, TILE_COUNT } from "../lib/numbers";
import { sendWinnerRecord } from "../lib/api/winnerRecords";
import type { BotSpeeds } from "../lib/settings";

export default function GameView({ dragDrop: initialDragDrop, botSpeeds }: { dragDrop: boolean; botSpeeds: BotSpeeds }) {
  const router = useRouter();
  const { session, ready } = useSession();

  useEffect(() => {
    // Ohne Session (Name, Stufe, Foto-Antwort) zurück zur Startseite
    if (ready && !session) router.replace("/");
  }, [ready, session, router]);

  if (!session) return null;
  // key: neue Einstellungen = komplett neues Spiel
  return (
    <Race
      key={`${session.playerName}-${session.algorithm}-${session.difficulty}-${session.photoConsent}`}
      session={session}
      initialDragDrop={initialDragDrop}
      initialSpeeds={botSpeeds}
    />
  );
}

/** Aktuelle Einstellungen vom Server holen. Bei Fehlern bleibt es, wie es war (null). */
async function fetchSettings(): Promise<{ dragDrop: boolean; botSpeeds: BotSpeeds; build?: string } | null> {
  try {
    const res = await fetch("/api/settings", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { dragDrop?: unknown; botSpeeds?: unknown; build?: unknown };
    if (typeof data.dragDrop !== "boolean" || typeof data.botSpeeds !== "object" || !data.botSpeeds) return null;
    return { dragDrop: data.dragDrop, botSpeeds: data.botSpeeds as BotSpeeds, build: typeof data.build === "string" ? data.build : undefined };
  } catch {
    return null;
  }
}

function Race({
  session,
  initialDragDrop,
  initialSpeeds,
}: {
  session: SessionData;
  initialDragDrop: boolean;
  initialSpeeds: BotSpeeds;
}) {
  const { setSession } = useSession();
  const [dragDrop, setDragDrop] = useState(initialDragDrop);
  const [speeds, setSpeeds] = useState(initialSpeeds);
  const difficulty = getDifficulty(session.difficulty);
  const botStepMs = speeds[session.difficulty] ?? difficulty.botStepMs;
  const race = useSortRace({ algorithm: session.algorithm, botStepMs, difficulty: difficulty.api });
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState("");
  const { start, phase, timeMs, proof } = race;

  // Erste Runde direkt beim Öffnen starten
  useEffect(() => {
    start();
  }, [start]);

  // Sieg → Zeit an die API schicken
  useEffect(() => {
    if (phase !== "won" || timeMs === null) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveState("saving");
    const { token, swaps, at } = proof();
    if (!token) {
      // Runde ohne Server-Ticket (Server war beim Start nicht erreichbar): kann nicht eingetragen werden
      setSaveState("error");
      return;
    }
    sendWinnerRecord({ name: session.playerName, timeMs, token, swaps, at })
      .then(() => !cancelled && setSaveState("saved"))
      .catch((e: unknown) => {
        if (cancelled) return;
        setSaveError(e instanceof Error ? e.message : "");
        setSaveState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [phase, timeMs, session.playerName, proof]);

  function playAgain() {
    setSaveState("idle");
    start();
    // Während des Countdowns (3 s) die Admin-Einstellungen auffrischen
    fetchSettings().then((settings) => {
      if (!settings) return;
      // Server hat eine neuere Version: Seite neu laden, sonst passen Spiel und Prüfung nicht zusammen
      if (settings.build && process.env.SM_BUILD && settings.build !== process.env.SM_BUILD) {
        window.location.reload();
        return;
      }
      setDragDrop(settings.dragDrop);
      setSpeeds(settings.botSpeeds);
    });
  }

  const playing = phase === "playing";

  return (
    <div
      // Spielfläche: kein Rechtsklick-Menü, kein Markieren von Text aus Versehen
      onContextMenu={(e) => e.preventDefault()}
      className="mx-auto flex w-full max-w-6xl flex-1 select-none flex-col gap-6 px-4 py-5 [-webkit-touch-callout:none] sm:px-6 sm:py-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-tile bg-card px-5 py-3 shadow-sheet ring-1 ring-graphite/5 sm:px-6">
        <div className="flex flex-col">
          <span className="text-xl font-extrabold tracking-tight">{session.playerName}</span>
          <span className="text-sm text-pencil">{difficulty.label}</span>
          {/* Für die Person mit der Kamera: auf einen Blick sehen, ob fotografiert werden darf */}
          <span
            className={`mt-1 w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              session.photoConsent ? "bg-ink/10 text-ink" : "bg-redpen/10 text-redpen"
            }`}
          >
            {session.photoConsent ? "Fotos erlaubt" : "Keine Fotos"}
          </span>
        </div>
        <span
          className={`text-4xl font-bold transition-colors sm:text-5xl ${playing ? "text-ink" : "text-graphite"}`}
          aria-label="Zeit"
        >
          <Stopwatch startedAt={race.startedAt} finishedAt={race.finishedAt} />
        </span>
      </div>

      <div className="relative flex flex-1 flex-col gap-8">
        <Lane title="Du" inPlace={countInPlace(race.playerTiles)} total={TILE_COUNT} tone="player">
          <Bars
            tiles={race.playerTiles}
            variant="player"
            selected={race.selected}
            onPick={race.pick}
            onSwap={race.swapTiles}
            allowDrag={dragDrop}
            disabled={!playing}
            className="h-[clamp(200px,38svh,380px)]"
          />
          <p className="min-h-5 text-sm text-pencil" aria-live="polite">
            {playing &&
              (race.selected !== null
                ? "Jetzt den Balken zum Tauschen antippen"
                : dragDrop
                  ? "Balken auf einen anderen ziehen oder zwei nacheinander antippen"
                  : "Zwei Balken nacheinander antippen, dann tauschen sie")}
          </p>
        </Lane>

        <Lane title="Bot" detail={ALGORITHMS[session.algorithm].label} inPlace={countInPlace(race.botTiles)} total={TILE_COUNT} tone="bot">
          <Bars tiles={race.botTiles} variant="bot" comparing={race.botComparing} swapMs={botStepMs} className="h-[clamp(90px,14svh,170px)]" />
        </Lane>

        <AnimatePresence>
          {phase === "countdown" && (
            <motion.div
              key="countdown"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 flex items-center justify-center bg-sheet/75 backdrop-blur-[2px]"
              aria-live="assertive"
            >
              <motion.span
                key={race.countdown}
                initial={{ scale: 1.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="font-mono text-[9rem] font-bold leading-none text-ink tabular"
              >
                {race.countdown}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(phase === "won" || phase === "lost") && (
        <ResultDialog
          won={phase === "won"}
          timeMs={race.timeMs}
          moves={race.moves}
          difficulty={difficulty}
          saveState={saveState}
          saveError={saveError}
          onAgain={playAgain}
          // Andere Stufe: neue Session-Daten → neue Runde startet sofort (key in GamePage)
          onDifficulty={(id: DifficultyId) => setSession({ ...session, difficulty: id })}
        />
      )}
    </div>
  );
}
