"use client";
/**
 * Popup vor dem Spielstart: Fotos ja oder nein. Spielen geht nur mit Ja.
 * Kurz gehalten; Details klappen auf, wer mehr wissen will.
 */
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { PHOTO_CONSENT_CONTACT, PHOTO_CONSENT_PURPOSES } from "../../lib/photoConsent";

export default function ConsentDialog({
  name,
  busy,
  declined,
  failed,
  onAnswer,
  onCancel,
}: {
  name: string;
  busy: boolean;
  /** Hat Nein gewählt: Hinweis zeigen, Ja bleibt möglich. */
  declined: boolean;
  /** Speichern ging nicht (Server weg?): nochmal versuchen. */
  failed: boolean;
  onAnswer: (given: boolean) => void;
  onCancel: () => void;
}) {
  const firstButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    firstButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-graphite/40 p-4 backdrop-blur-[2px] sm:items-center" role="presentation">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-title"
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="flex w-full max-w-md flex-col gap-5 rounded-tile bg-card p-6 shadow-sheet ring-1 ring-graphite/10 sm:p-7"
      >
        <div className="flex flex-col gap-2">
          <h2 id="consent-title" className="text-3xl font-extrabold tracking-tight">
            Fotos, {name}?
          </h2>
          <p className="text-lg leading-snug text-pencil">Dürfen wir beim Spielen Fotos von dir machen und für unser Projekt verwenden?</p>
          <p className="text-sm font-semibold text-graphite">Mitspielen geht nur mit Ja.</p>
        </div>

        {declined && (
          <p role="alert" className="rounded-tile bg-redpen/10 p-3 font-semibold text-redpen">
            Schade! Ohne Ja kannst du leider nicht mitspielen.
          </p>
        )}
        {failed && (
          <p role="alert" className="rounded-tile bg-redpen/10 p-3 font-semibold text-redpen">
            Konnte nicht gespeichert werden. Bitte nochmal tippen.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            ref={firstButton}
            type="button"
            disabled={busy}
            onClick={() => onAnswer(true)}
            className="h-16 rounded-tile bg-ink text-lg font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-50"
          >
            Ja, passt
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onAnswer(false)}
            className="h-16 rounded-tile bg-card text-lg font-bold ring-1 ring-graphite/20 transition-transform active:scale-[0.97] disabled:opacity-50"
          >
            Nein, lieber nicht
          </button>
        </div>

        <details className="text-sm text-pencil">
          <summary className="cursor-pointer py-1 font-semibold text-graphite">Mehr dazu</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Wofür: {PHOTO_CONSENT_PURPOSES.join(", ")}.</li>
            <li>Bei „Nein“ kannst du leider nicht mitspielen.</li>
            <li>Meinung ändern geht jederzeit: einfach bei {PHOTO_CONSENT_CONTACT} melden. Neue Fotos machen wir dann keine mehr.</li>
            <li>Unter 14 brauchen wir auch die Zustimmung deiner Eltern.</li>
            <li>
              Alles ganz genau:{" "}
              <a href="/datenschutz" target="_blank" className="font-semibold text-ink underline underline-offset-2">
                Datenschutz
              </a>
            </li>
          </ul>
        </details>

        <button type="button" onClick={onCancel} className="h-10 text-sm font-semibold text-pencil">
          Abbrechen
        </button>
      </motion.div>
    </div>
  );
}
