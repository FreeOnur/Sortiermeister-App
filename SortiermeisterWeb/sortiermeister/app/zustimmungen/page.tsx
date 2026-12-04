/**
 * /zustimmungen: Wer hat bei den Fotos Ja oder Nein gesagt? Nur mit Passwort, nur lesen.
 * Steht absichtlich nicht im Menü. Pro Name zählt die neueste Entscheidung.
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

export const metadata: Metadata = { title: "Zustimmungen", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ZustimmungenPage({ searchParams }: { searchParams: Promise<{ fehler?: string }> }) {
  const { fehler } = await searchParams;
  const loggedIn = verifyToken((await cookies()).get(ADMIN_COOKIE)?.value);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Zustimmungen</h1>
      {!adminEnabled() ? (
        <Card>Diese Seite ist aus. Auf dem Server fehlt SORTIERMEISTER_ADMIN_PASSWORD in der .env (siehe README).</Card>
      ) : loggedIn ? (
        <ConsentList />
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
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-ink/10 px-3 py-1 font-semibold text-ink">{yes} Ja</span>
        <span className="rounded-full bg-redpen/10 px-3 py-1 font-semibold text-redpen">{rows.length - yes} Nein</span>
        <div className="ml-auto flex gap-2">
          <a href="/api/admin/consents" className="flex h-11 items-center rounded-tile bg-card px-4 font-semibold ring-1 ring-graphite/15">
            Als CSV laden
          </a>
          <form action="/api/admin/logout" method="post">
            <button type="submit" className="h-11 rounded-tile px-4 font-semibold text-pencil">
              Abmelden
            </button>
          </form>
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
                  <td className="max-w-0 truncate py-3 pl-5 pr-4 text-lg">{latest.name}</td>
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
