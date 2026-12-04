import type { Metadata } from "next";
import Link from "next/link";
import {
  PHOTO_CONSENT_CONTACT,
  PHOTO_CONSENT_PURPOSES,
  PHOTO_CONSENT_VERSION,
} from "../lib/photoConsent";

export const metadata: Metadata = { title: "Fotos" };

/** Voller Text zur Foto-Zustimmung. Kurzfassung steht auf der Startseite. */
export default function FotosPage() {
  const version = new Date(PHOTO_CONSENT_VERSION).toLocaleDateString("de-AT");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Fotos</h1>

      <div className="flex flex-col gap-5 rounded-tile bg-card p-6 leading-relaxed shadow-sheet ring-1 ring-graphite/5 sm:p-8">
        <p>
          Beim Spielen von Sortiermeister machen wir manchmal Fotos. Bevor du spielst, wählst du, ob Fotos von dir
          verwendet werden dürfen. Deine Entscheidung wird mit deinem Namen und der Uhrzeit gespeichert.
        </p>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Wenn du „Ja“ wählst, dürfen wir Fotos von dir verwenden:</h2>
          <ul className="list-disc space-y-1 pl-5">
            {PHOTO_CONSENT_PURPOSES.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="text-pencil">
            Dafür gibt es kein Geld. Wir verwenden keine Fotos, die dich bloßstellen.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Wenn du „Nein“ wählst</h2>
          <p>Kannst du ganz normal spielen. Wir verwenden dann keine Fotos von dir.</p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Meinung ändern</h2>
          <p>
            Du kannst deine Zustimmung jederzeit zurücknehmen, ohne Grund. Sag einfach Bescheid bei{" "}
            {PHOTO_CONSENT_CONTACT}. Danach verwenden wir keine neuen Fotos von dir mehr und löschen sie, wo wir
            können. Was bis dahin schon gedruckt oder veröffentlicht war, bleibt davon unberührt.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Deine Rechte</h2>
          <p>
            Du kannst jederzeit fragen, was über dich gespeichert ist, und verlangen, dass es gelöscht wird. Wenn du
            glaubst, dass wir etwas falsch machen, kannst du dich bei der Datenschutzbehörde beschweren (dsb.gv.at).
            Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).
          </p>
          <p className="text-pencil">
            Wenn du unter 14 bist, brauchen wir zusätzlich die Zustimmung deiner Eltern.
          </p>
        </section>

        <p className="text-sm text-pencil">Fassung vom {version}</p>
      </div>

      <Link href="/" className="flex h-12 w-fit items-center rounded-tile bg-ink px-6 font-bold text-white transition-transform active:scale-[0.98]">
        Zurück zum Spiel
      </Link>
    </div>
  );
}
