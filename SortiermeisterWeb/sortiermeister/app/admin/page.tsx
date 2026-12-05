/**
 * /admin: Admin-Panel, nur mit Passwort. Steht absichtlich nicht im Menü.
 *  - Einstellungen: welche Algorithmen der Bot haben darf (Standard: nur Bubble Sort).
 *  - Bedienung: ob man im Spiel Balken ziehen darf (Drag & Drop) oder nur antippen.
 *  - Bot-Tempo: wie schnell der Bot pro Stufe ist.
 *  - Bestenliste: falsche Einträge löschen, Namen sperren (alle Einträge weg, kann nicht mehr eingetragen werden).
 *  - Foto-Zustimmungen: wer Ja oder Nein gesagt hat (nur lesen). Pro Name zählt die neueste.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  adminEnabled,
  fetchConsents,
  formatWhen,
  latestPerName,
  verifyToken,
} from "../lib/adminAuth";
import { BOT_SPEED_MAX, BOT_SPEED_MIN, DEFAULT_BOT_SPEEDS, getBlockedNames, getBotAlgorithms, getBotSpeeds, getDragDrop } from "../lib/settings";
import { DIFFICULTIES } from "../lib/difficulty";
import { formatDuration, parseTimeSpan } from "../lib/time";
import { ALGORITHM_IDS, ALGORITHMS } from "../game/algorithms";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ fehler?: string; einstellungen?: string; bedienung?: string; tempo?: string; bestenliste?: string }>;
}) {
  const { fehler, einstellungen, bedienung, tempo, bestenliste } = await searchParams;
  const loggedIn = verifyToken((await cookies()).get(ADMIN_COOKIE)?.value);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Admin</h1>
        {loggedIn && adminEnabled() && (
          <form action="/api/admin/logout" method="post">
            <button type="submit" className="h-11 rounded-tile px-4 font-semibold text-pencil ring-1 ring-graphite/15">
              Abmelden
            </button>
          </form>
        )}
      </div>
      {!adminEnabled() ? (
        <Card>Diese Seite ist aus. Auf dem Server fehlt SORTIERMEISTER_ADMIN_PASSWORD in der .env (siehe README).</Card>
      ) : loggedIn ? (
        <>
          <Settings status={einstellungen} />
          <Controls status={bedienung} />
          <Speeds status={tempo} />
          <Records status={bestenliste} />
          <ConsentList />
        </>
      ) : (
        <Login error={fehler} />
      )}
    </div>
  );
}

function Login({ error }: { error?: string }) {
  return (
    <form action="/api/admin/login" method="post" className="flex max-w-sm flex-col gap-3 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5">
      <label htmlFor="password" className="font-semibold">
        Passwort
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        className="h-14 rounded-tile border border-graphite/15 bg-sheet px-4 text-lg focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-ink/20"
      />
      {error && (
        <p className="text-sm text-redpen" role="alert">
          {error === "warten" ? "Zu viele Versuche, eine Minute warten." : "Falsches Passwort."}
        </p>
      )}
      <button type="submit" className="h-14 rounded-tile bg-ink text-lg font-bold text-white transition-transform active:scale-[0.98]">
        Anmelden
      </button>
    </form>
  );
}

async function Settings({ status }: { status?: string }) {
  const enabled = await getBotAlgorithms();
  return (
    <form action="/api/admin/settings" method="post" className="flex flex-col gap-4 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5">
      <h2 className="text-2xl font-extrabold tracking-tight">Bot-Algorithmen</h2>
      <p className="text-pencil">Was man auf der Startseite wählen kann. Nur einer = keine Auswahl, der Bot nimmt immer diesen.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ALGORITHM_IDS.map((id) => (
          <label
            key={id}
            className="flex h-14 cursor-pointer items-center gap-3 rounded-tile border border-graphite/12 px-4 font-semibold has-[:checked]:border-ink has-[:checked]:bg-ink/[0.05] has-[:checked]:text-ink"
          >
            <input type="checkbox" name="algo" value={id} defaultChecked={enabled.includes(id)} className="size-5 accent-ink" />
            {ALGORITHMS[id].label}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="h-12 rounded-tile bg-ink px-6 font-bold text-white transition-transform active:scale-[0.98]">
          Speichern
        </button>
        {status === "ok" && <span className="font-semibold text-ink">Gespeichert.</span>}
        {status === "leer" && <span className="text-redpen">Mindestens einen auswählen.</span>}
        {status === "fehler" && <span className="text-redpen">Speichern hat nicht geklappt.</span>}
      </div>
    </form>
  );
}

async function Controls({ status }: { status?: string }) {
  const dragDrop = await getDragDrop();
  return (
    <form action="/api/admin/settings" method="post" className="flex flex-col gap-4 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5">
      <input type="hidden" name="bereich" value="bedienung" />
      <h2 className="text-2xl font-extrabold tracking-tight">Bedienung im Spiel</h2>
      <p className="text-pencil">
        An: Balken mit Maus oder Finger auf einen anderen ziehen, loslassen tauscht. Antippen geht immer.
        Aus: nur zwei Balken nacheinander antippen.
      </p>
      <label className="flex h-14 w-fit cursor-pointer items-center gap-3 rounded-tile border border-graphite/12 px-4 font-semibold has-[:checked]:border-ink has-[:checked]:bg-ink/[0.05] has-[:checked]:text-ink">
        <input type="checkbox" name="dragDrop" value="on" defaultChecked={dragDrop} className="size-5 accent-ink" />
        Drag &amp; Drop erlaubt
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="h-12 rounded-tile bg-ink px-6 font-bold text-white transition-transform active:scale-[0.98]">
          Speichern
        </button>
        {status === "ok" && (
          <span className="font-semibold text-ink">Gespeichert. Gilt ab der nächsten Runde.</span>
        )}
        {status === "fehler" && <span className="text-redpen">Speichern hat nicht geklappt.</span>}
      </div>
    </form>
  );
}

/** Sekunden schön anzeigen: 650 → "0,65" */
const toSeconds = (ms: number) => (ms / 1000).toLocaleString("de-AT", { maximumFractionDigits: 3 });

async function Speeds({ status }: { status?: string }) {
  const speeds = await getBotSpeeds();
  return (
    <form action="/api/admin/settings" method="post" className="flex flex-col gap-4 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5">
      <input type="hidden" name="bereich" value="tempo" />
      <h2 className="text-2xl font-extrabold tracking-tight">Bot-Tempo</h2>
      <p className="text-pencil">
        Sekunden pro Bot-Schritt. Kleiner = schnellerer Bot. Erlaubt: {toSeconds(BOT_SPEED_MIN)} bis {toSeconds(BOT_SPEED_MAX)} s.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DIFFICULTIES.map((d) => (
          <label key={d.id} className="flex flex-col gap-1 font-semibold">
            {d.label}
            <span className="flex items-center gap-2">
              <input
                type="number"
                name={`speed_${d.id}`}
                inputMode="decimal"
                min={BOT_SPEED_MIN / 1000}
                max={BOT_SPEED_MAX / 1000}
                step={0.01}
                defaultValue={speeds[d.id] / 1000}
                required
                className="h-12 w-full rounded-tile border border-graphite/15 bg-sheet px-3 text-lg font-normal focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/20"
              />
              <span className="text-pencil">s</span>
            </span>
            <span className="text-xs font-normal text-pencil">Standard {toSeconds(DEFAULT_BOT_SPEEDS[d.id])} s</span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="h-12 rounded-tile bg-ink px-6 font-bold text-white transition-transform active:scale-[0.98]">
          Speichern
        </button>
        <button type="submit" name="reset" value="1" formNoValidate className="h-12 rounded-tile px-5 font-semibold ring-1 ring-graphite/15">
          Standard
        </button>
        {status === "ok" && <span className="font-semibold text-ink">Gespeichert. Gilt ab der nächsten Runde.</span>}
        {status === "ungueltig" && <span className="text-redpen">Bitte nur Werte von {toSeconds(BOT_SPEED_MIN)} bis {toSeconds(BOT_SPEED_MAX)} s.</span>}
        {status === "fehler" && <span className="text-redpen">Speichern hat nicht geklappt.</span>}
      </div>
    </form>
  );
}

type RecordRow = { id: number; name: string; time: string; difficulty: string | null; achievedAt: string };

async function Records({ status }: { status?: string }) {
  let rows: RecordRow[];
  const blocked = await getBlockedNames();
  try {
    const res = await fetch(`${process.env.API_URL || "http://localhost:8080"}/api/WinnerRecord?limit=50`, { cache: "no-store" });
    if (!res.ok) throw new Error();
    rows = (await res.json()) as RecordRow[];
  } catch {
    return <Card>Die Bestenliste ist gerade nicht erreichbar. Läuft die RestAPI?</Card>;
  }
  return (
    <section id="bestenliste" className="flex flex-col gap-4 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5">
      <h2 className="text-2xl font-extrabold tracking-tight">Bestenliste</h2>
      <p className="text-pencil">
        Die schnellsten 50 (pro Name nur die beste Zeit). <b>Löschen</b> entfernt nur diesen Eintrag (danach erscheint die
        nächstbeste Zeit des Namens). <b>Sperren</b> entfernt alle Einträge des Namens, und er kann nicht mehr eingetragen werden.
      </p>
      {status === "geloescht" && <p className="font-semibold text-ink">Gelöscht.</p>}
      {status === "gesperrt" && <p className="font-semibold text-ink">Name gesperrt, alle Einträge entfernt.</p>}
      {status === "entsperrt" && <p className="font-semibold text-ink">Sperre aufgehoben.</p>}
      {status === "fehler" && <p className="text-redpen">Hat nicht geklappt.</p>}
      {rows.length === 0 ? (
        <p className="text-pencil">Noch keine Einträge.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-grid last:border-b-0">
                  <td className="py-2 pr-3 text-lg leading-tight [overflow-wrap:anywhere]">{r.name}</td>
                  <td className="py-2 pr-3 font-mono tabular">
                    {formatDuration(parseTimeSpan(r.time))}
                    {/* Unter 3 s ist sehr schnell: lieber einmal nachfragen, ob das echt war */}
                    {parseTimeSpan(r.time) < 3000 && (
                      <span className="ml-2 rounded-full bg-redpen/10 px-2 py-0.5 font-sans text-xs font-semibold text-redpen">prüfen</span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-sm text-pencil">{r.difficulty ?? "–"}</td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-2">
                      <form action="/api/admin/records" method="post">
                        <input type="hidden" name="aktion" value="loeschen" />
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="h-10 rounded-tile px-4 font-semibold text-redpen ring-1 ring-redpen/30">
                          Löschen
                        </button>
                      </form>
                      <form action="/api/admin/records" method="post">
                        <input type="hidden" name="aktion" value="sperren" />
                        <input type="hidden" name="name" value={r.name} />
                        <button type="submit" className="h-10 rounded-tile bg-redpen px-4 font-semibold text-white">
                          Sperren
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {blocked.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-grid pt-4">
          <h3 className="font-bold">Gesperrte Namen</h3>
          <ul className="flex flex-wrap gap-2">
            {blocked.map((n) => (
              <li key={n}>
                <form action="/api/admin/records" method="post" className="flex items-center gap-2 rounded-tile bg-sheet py-1 pl-3 pr-1 ring-1 ring-graphite/10">
                  <span className="[overflow-wrap:anywhere]">{n}</span>
                  <input type="hidden" name="aktion" value="entsperren" />
                  <input type="hidden" name="name" value={n} />
                  <button type="submit" className="h-9 rounded-tile px-3 text-sm font-semibold ring-1 ring-graphite/15">
                    Entsperren
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

async function ConsentList() {
  let rows: ReturnType<typeof latestPerName>;
  try {
    rows = latestPerName(await fetchConsents());
  } catch {
    return <Card>Die Liste ist gerade nicht erreichbar. Läuft die RestAPI?</Card>;
  }
  const yes = rows.filter((r) => r.latest.given).length;

  return (
    <>
      <h2 className="mt-4 text-2xl font-extrabold tracking-tight">Foto-Zustimmungen</h2>
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-ink/10 px-3 py-1 font-semibold text-ink">{yes} Ja</span>
        <span className="rounded-full bg-redpen/10 px-3 py-1 font-semibold text-redpen">{rows.length - yes} Nein</span>
        <div className="ml-auto flex gap-2">
          <a href="/api/admin/consents" className="flex h-11 items-center rounded-tile bg-card px-4 font-semibold ring-1 ring-graphite/15">
            Als CSV laden
          </a>
        </div>
      </div>

      {rows.length === 0 ? (
        <Card>Noch niemand hat entschieden.</Card>
      ) : (
        <div className="overflow-hidden rounded-tile bg-card shadow-sheet ring-1 ring-graphite/5">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-grid text-sm text-pencil">
                <th scope="col" className="py-3 pl-5 font-normal">Name</th>
                <th scope="col" className="py-3 font-normal">Fotos</th>
                <th scope="col" className="py-3 pr-5 text-right font-normal">Zuletzt</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ latest, count }) => (
                <tr key={latest.id} className="border-b border-grid last:border-b-0">
                  <td className="py-3 pl-5 pr-4 text-lg leading-tight [overflow-wrap:anywhere]">{latest.name}</td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                        latest.given ? "bg-ink/10 text-ink" : "bg-redpen/10 text-redpen"
                      }`}
                    >
                      {latest.given ? "Ja" : "Nein"}
                    </span>
                  </td>
                  <td className="py-3 pr-5 text-right font-mono text-sm text-pencil tabular">
                    {formatWhen(latest.decidedAt)}
                    {count > 1 && <span className="ml-2 font-sans">({count}×)</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-pencil">Pro Name zählt die neueste Entscheidung. Den ganzen Verlauf enthält die CSV.</p>
    </>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <p className="rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/5">{children}</p>;
}
