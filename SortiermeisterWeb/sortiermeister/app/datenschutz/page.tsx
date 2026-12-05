import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  PHOTO_CONSENT_CONTACT,
  PHOTO_CONSENT_PURPOSES,
  PHOTO_CONSENT_VERSION,
  PRIVACY_CONTROLLER,
} from "../lib/photoConsent";

export const metadata: Metadata = { title: "Datenschutz" };

/**
 * Ausführliche Datenschutzerklärung. Absichtlich nur unten im Footer und im Foto-Popup
 * ("Mehr dazu") verlinkt: Wer es genau wissen will, findet hier alles.
 * Inhalte an echte Gegebenheiten anpassen (Verantwortlicher in lib/photoConsent.ts).
 */
export default function DatenschutzPage() {
  const version = new Date(PHOTO_CONSENT_VERSION).toLocaleDateString("de-AT");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em]">Datenschutz</h1>
      <p className="text-lg text-pencil">
        Hier steht ganz genau, welche Daten Sortiermeister speichert, warum, wie lange und welche Rechte du hast.
      </p>

      <article className="flex flex-col gap-8 rounded-tile bg-card p-6 leading-relaxed shadow-sheet ring-1 ring-graphite/5 sm:p-8">
        <Section title="1. Wer ist verantwortlich?">
          <p>
            {PRIVACY_CONTROLLER.name}
            <br />
            {PRIVACY_CONTROLLER.address}
            <br />
            {PRIVACY_CONTROLLER.email}
          </p>
          <p>Bei Fragen zum Datenschutz oder um deine Rechte zu nutzen, wende dich an {PHOTO_CONSENT_CONTACT}.</p>
        </Section>

        <Section title="2. Kurz gesagt">
          <ul className="list-disc space-y-1 pl-5">
            <li>Wir speichern nur, was das Spiel braucht: den Namen, den du eintippst, deine Siegerzeiten und deine Foto-Entscheidung.</li>
            <li>Es gibt keine Werbung, keine Analyse-Tools, keine Tracker und keine Anmeldung für Spieler.</li>
            <li>Alles läuft auf einem eigenen Server. Wir geben nichts an andere Firmen weiter.</li>
            <li>Schriften und alle anderen Dateien kommen vom selben Server, nicht von Google oder anderen Anbietern.</li>
          </ul>
        </Section>

        <Section title="3. Welche Daten, wofür, auf welcher Grundlage?">
          <Table
            rows={[
              [
                "Name in der Bestenliste, Zeit, Stufe, Datum",
                "Nur wenn du gewinnst. Damit die Bestenliste funktioniert.",
                "Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am Spiel). Du entscheidest selbst, welchen Namen du eintippst, ein Spitzname reicht.",
              ],
              [
                "Foto-Entscheidung: Name, Ja/Nein, Zeitpunkt, Textfassung",
                "Damit wir nachweisen können, wer Fotos erlaubt hat.",
                "Art. 6 Abs. 1 lit. c und Art. 7 Abs. 1 DSGVO (Nachweis der Einwilligung).",
              ],
              [
                "Fotos (nur bei „Ja“)",
                PHOTO_CONSENT_PURPOSES.join("; ") + ".",
                "Art. 6 Abs. 1 lit. a DSGVO (deine Einwilligung), § 78 UrhG.",
              ],
              [
                "Einstellungen im Browser (Name, Stufe, Foto-Antwort der aktuellen Runde)",
                "Damit du nach dem Neuladen weiterspielen kannst. Liegt nur in deinem Browser (sessionStorage) und ist weg, sobald der Tab zu ist.",
                "§ 165 Abs. 3 TKG 2021 (technisch nötig).",
              ],
              [
                "IP-Adresse",
                "Nur kurz im Arbeitsspeicher, um Spam zu verhindern (höchstens einige Einträge pro Minute). Wird nicht gespeichert.",
                "Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch).",
              ],
            ]}
          />
          <p className="text-sm text-pencil">
            Cookies: Spieler bekommen keine. Nur wer sich im Admin-Bereich anmeldet, bekommt ein technisch nötiges Anmelde-Cookie (8 Stunden gültig).
          </p>
        </Section>

        <Section title="4. Fotos genauer">
          <ul className="list-disc space-y-1 pl-5">
            <li>Vor jedem Spiel fragen wir: Dürfen wir beim Spielen Fotos von dir machen und verwenden?</li>
            <li>Mitspielen ist nur mit „Ja“ möglich. Bei „Nein“ speichern wir nur diese Entscheidung und du kannst nicht mitspielen. Das Mitspielen selbst ist freiwillig.</li>
            <li>Bei „Ja“ verwenden wir Fotos nur für: {PHOTO_CONSENT_PURPOSES.join(", ")}.</li>
            <li>Du bekommst dafür kein Geld. Wir verwenden keine Fotos, die dich bloßstellen oder deinen berechtigten Interessen schaden.</li>
            <li>Wenn du unter 14 Jahre alt bist, brauchen wir zusätzlich die Zustimmung deiner Eltern bzw. Erziehungsberechtigten.</li>
            <li>
              Widerruf: jederzeit, ohne Grund, bei {PHOTO_CONSENT_CONTACT}, oder indem du beim nächsten Spiel mit demselben Namen „Nein“ wählst.
              Ab dann verwenden wir keine Fotos von dir mehr neu und löschen sie, wo das möglich ist. Was vorher rechtmäßig veröffentlicht
              oder gedruckt wurde, bleibt davon unberührt.
            </li>
          </ul>
        </Section>

        <Section title="5. Wie lange wird gespeichert?">
          <ul className="list-disc space-y-1 pl-5">
            <li>Bestenliste: bis das Projekt endet oder du die Löschung verlangst.</li>
            <li>Foto-Entscheidungen: so lange wir Fotos von dir verwenden, danach bis zu drei Jahre als Nachweis, dann werden sie gelöscht.</li>
            <li>Fotos: bis zum Ende des Projekts oder bis zu deinem Widerruf.</li>
          </ul>
        </Section>

        <Section title="6. Wer bekommt die Daten?">
          <p>
            Niemand außerhalb des Projektteams. Die Bestenliste (Name und Zeit) ist für alle sichtbar, die das Spiel öffnen. Die Liste der
            Foto-Entscheidungen sieht nur das Projektteam mit Passwort. Fotos werden nur für die oben genannten Zwecke gezeigt.
          </p>
        </Section>

        <Section title="7. Deine Rechte">
          <ul className="list-disc space-y-1 pl-5">
            <li>Auskunft: Du kannst fragen, was über dich gespeichert ist (Art. 15 DSGVO).</li>
            <li>Berichtigung: falscher Name? Wir korrigieren ihn (Art. 16).</li>
            <li>Löschung: Wir löschen deine Einträge (Art. 17).</li>
            <li>Einschränkung und Widerspruch (Art. 18 und 21).</li>
            <li>Datenübertragbarkeit (Art. 20).</li>
            <li>Widerruf deiner Einwilligung jederzeit, mit Wirkung für die Zukunft (Art. 7 Abs. 3).</li>
            <li>
              Beschwerde bei der Österreichischen Datenschutzbehörde, Barichgasse 40–42, 1030 Wien, dsb@dsb.gv.at, www.dsb.gv.at.
            </li>
          </ul>
        </Section>

        <Section title="8. Sicherheit">
          <p>
            Die Datenbank ist von außen nicht erreichbar, nur über die Website. Alle Eingaben werden geprüft. Die Programme laufen ohne
            Administratorrechte. Die Liste der Foto-Entscheidungen ist mit einem Passwort geschützt.
          </p>
        </Section>

        <p className="text-sm text-pencil">Stand: {version}</p>
      </article>

      <Link href="/" className="flex h-12 w-fit items-center rounded-tile bg-ink px-6 font-bold text-white transition-transform active:scale-[0.98]">
        Zurück zum Spiel
      </Link>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Table({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-grid text-pencil">
            <th scope="col" className="py-2 pr-3 font-normal">Was</th>
            <th scope="col" className="py-2 pr-3 font-normal">Wofür</th>
            <th scope="col" className="py-2 font-normal">Rechtsgrundlage</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([what, why, basis]) => (
            <tr key={what} className="border-b border-grid align-top last:border-b-0">
              <td className="py-2 pr-3 font-semibold">{what}</td>
              <td className="py-2 pr-3">{why}</td>
              <td className="py-2 text-pencil">{basis}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
