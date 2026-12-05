import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { PHOTO_CONSENT_CONTACT, PHOTO_CONSENT_PURPOSES, PHOTO_CONSENT_VERSION } from "../lib/photoConsent";

export const metadata: Metadata = { title: "Fotos" };

/** Voller Text zur Foto-Zustimmung, so kurz wie möglich. Das Popup fragt beim Spielstart. */
export default function FotosPage() {
  const version = new Date(PHOTO_CONSENT_VERSION).toLocaleDateString("de-AT");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Fotos</h1>

      <dl className="flex flex-col gap-4 rounded-tile bg-card p-6 leading-relaxed shadow-sheet ring-1 ring-graphite/5 sm:p-8">
        <Row title="Wofür">{PHOTO_CONSENT_PURPOSES.join(", ")}. Ohne Bezahlung, nie bloßstellend.</Row>
        <Row title="Bei Nein">Dann kannst du leider nicht mitspielen. Mitspielen geht nur mit Ja.</Row>
        <Row title="Meinung ändern">
          Jederzeit, ohne Grund: bei {PHOTO_CONSENT_CONTACT} melden. Schon Gedrucktes bleibt.
        </Row>
        <Row title="Unter 14">Deine Eltern müssen auch zustimmen.</Row>
        <Row title="Deine Rechte">
          Auskunft und Löschung jederzeit. Beschwerde: Datenschutzbehörde (dsb.gv.at). Grundlage: Art. 6 Abs. 1 lit. a DSGVO.
        </Row>
        <p className="text-sm text-pencil">
          Fassung vom {version} ·{" "}
          <Link href="/datenschutz" className="underline underline-offset-2">
            Alles ganz genau: Datenschutz
          </Link>
        </p>
      </dl>

      <Link href="/" className="flex h-12 w-fit items-center rounded-tile bg-ink px-6 font-bold text-white transition-transform active:scale-[0.98]">
        Zurück zum Spiel
      </Link>
    </div>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className="font-bold">{title}</dt>
      <dd className="text-pencil">{children}</dd>
    </div>
  );
}
