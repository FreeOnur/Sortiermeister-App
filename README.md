# Sortiermeister

Sortier acht Zahlen schneller als der Bot. Du tauschst Balken per Antippen oder per Drag & Drop (Maus oder Finger, im Admin-Panel abschaltbar), der Bot sortiert gleichzeitig mit Bubble Sort oder Insertion Sort. Wer gewinnt, landet in der Bestenliste, getrennt nach Schwierigkeit. Pro Name zählt nur die schnellste Zeit (Groß-/Kleinschreibung egal), lange Namen werden umgebrochen statt abgeschnitten.

| Stufe | Bot macht einen Vergleich alle |
| --- | --- |
| Easy | 0,8 s |
| Medium | 0,4 s |
| Hard | 0,09 s |

(Standardwerte, im Admin-Panel änderbar. Früher gab es noch "Super Hard": das ist jetzt Hard, alte Super-Hard-Zeiten zählen in der Bestenliste als Hard.)

## So hängt alles zusammen

```
Browser ──► Website (Next.js, Port 3000) ──► RestAPI (.NET 8, nur intern) ──► SQLite-Datei
            /api/records prüft alles         speichert die Siege              Rekorde
```

- **Website**: Startseite (Name, Stufe, Algorithmus), Spiel, Bestenliste. Das Spiel läuft komplett im Browser.
- **RestAPI**: speichert nur die Siege (die Bestenliste). Ohne sie läuft das Spiel trotzdem, nur ohne Bestenliste.
- Der Browser spricht **nie direkt** mit der RestAPI, sondern mit `/api/records` auf der Website (`app/api/records/route.ts`). Erst die Website redet im Docker-Netz mit der RestAPI.

## Sicherheit

- Von außen ist nur die Website erreichbar. Die RestAPI hat im Docker keinen offenen Port, ihr `DELETE` und alles andere ist von außen nicht aufrufbar.
- `/api/records` lässt nur `GET` (Liste) und `POST` (neuer Rekord) durch. Name 1 bis 24 Zeichen ohne Steuerzeichen, gesperrte Namen (Admin-Panel) werden abgelehnt. Max. 10 Einträge pro Minute und IP, 12 neue Runden pro Minute und IP. Die IP ist immer die echte der Verbindung (`start.cjs` überschreibt mitgeschickte `X-Forwarded-For`).
- Die RestAPI prüft nochmal (Validator) und gibt bei Fehlern keine Interna heraus.
- **SQL-Injection**: nicht möglich, Entity Framework übergibt alle Werte als Parameter. Getestet mit `x'); DROP TABLE W;--` als Name: wird als normaler Text gespeichert.
- **XSS**: React gibt Namen immer als Text aus, `<img onerror=...>` erscheint nur als Text.
- Container laufen ohne Root, ohne Zusatzrechte (`cap_drop: ALL`, `no-new-privileges`), die Website mit schreibgeschütztem Dateisystem.
- **Schummeln** (`app/lib/roundToken.ts`): Der Server würfelt jede Runde und gibt ein unterschriebenes Ticket (Zahlen, Stufe, Algorithmus, Bot-Tempo, Startzeit). Beim Sieg spielt er alle Züge nach, misst die Zeit selbst (Browser darf höchstens 0,4 s genauer sein), prüft, dass der Bot nicht schneller war, und verlangt menschliches Tempo: mind. 0,8 s + 0,35 s pro Tausch, erster Tausch ab 0,3 s, zwei Tausche mind. 0,15 s auseinander. Jedes Ticket gilt einmal.
- Ehrlich: Ein Skript, das so langsam „tippt“ wie ein sehr schneller Mensch, lässt sich nicht erkennen (schafft ca. 2,2 s). Darum markiert das Admin-Panel Zeiten unter 3 s mit „prüfen“, dort kann man löschen oder sperren. Jeder Eintragsversuch steht ohne IP im Log: `docker compose -f docker-compose.production.yml -p sortiermeister logs web | grep bestenliste`.
- Nach einem Update lädt sich ein Tablet mit alter Version bei „Nochmal spielen“ selbst neu (Build-Kennung in `/api/settings`).

## Auf einem Server laufen lassen

```bash
docker compose -f docker-compose.production.yml -p sortiermeister up -d --build
```

Dann ist das Spiel unter `http://<server-ip>:3000` erreichbar. Anderer Port: `SORTIERMEISTER_PORT=8090` davor schreiben. Die Datenbank liegt im Docker-Volume `sortiermeister_sortiermeister-db` und überlebt Neustarts und Updates.

Update: `git pull`, dann denselben Befehl nochmal.

## Notfall: lokal starten

Wenn auf dem Server oder mit dem Link etwas nicht geht: Repo klonen und einen Befehl ausführen. Braucht nur Docker. Läuft nur auf dem eigenen Rechner (`127.0.0.1`), mit eigenen Containern und eigener Datenbank, der Server-Betrieb bleibt unberührt.

```bash
./start-lokal.sh            # Linux/Mac: nimmt Port 3000 oder den nächsten freien, zeigt die Adresse
./start-lokal.sh stop       # stoppen
./start-lokal.sh logs       # Fehler ansehen
```

Windows: Doppelklick auf `start-lokal.bat` (braucht Docker Desktop). Ohne Docker: `start-sortiermeister.bat` (braucht .NET 8 SDK und Node.js).

## Admin-Panel (`/admin`)

`http://<server-ip>:3000/admin`, steht nicht im Menü, nur mit Passwort:

- **Bot-Algorithmen**: welche Algorithmen man auf der Startseite für den Bot wählen kann. Standard: nur Bubble Sort, dann gibt es gar keine Auswahl. Mehrere angehakt = Auswahl erscheint.
- **Bedienung im Spiel**: „Drag & Drop erlaubt“ an/aus. An (Standard): Balken auf einen anderen ziehen, der andere rutscht schon als Vorschau ins freie Fach, loslassen tauscht. Aus: nur zwei Balken nacheinander antippen. Antippen geht immer. Gilt ab der nächsten Runde (Seite laden oder „Nochmal spielen“). Nur deine Balken lassen sich ziehen, Bot und Demos nie.
- **Bot-Tempo**: Sekunden pro Bot-Schritt für jede Stufe (0,03 bis 3 s), Knopf „Standard“ setzt zurück. Gilt ab der nächsten Runde.
- **Foto-Zustimmungen**: wer Ja oder Nein gesagt hat (nur lesen), pro Name die neueste Entscheidung, Download als CSV für Excel.

Das Passwort steht nur auf dem Server in `.env` (nie im Repo):

```
SORTIERMEISTER_ADMIN_PASSWORD=<mind. 8 Zeichen>
```

Ohne diese Zeile ist das Admin-Panel aus. Passwort ändern: Zeile anpassen, dann `docker compose -f docker-compose.production.yml -p sortiermeister up -d web`. Alte Anmeldungen sind danach ungültig.

## Fotos

Beim Klick auf „Spiel starten“ fragt ein Popup: **Dürfen wir beim Spielen Fotos von dir machen und verwenden?** Ja und Nein gehen beide, gespielt wird in jedem Fall. Im Spiel steht oben „Fotos erlaubt“ oder „Keine Fotos“ (für die Person mit der Kamera). Gespeichert werden Name, Ja/Nein, Uhrzeit und Textfassung; klappt das Speichern nicht, kann man nochmal tippen. Zwecke, Kontakt und Verantwortlicher stehen in `app/lib/photoConsent.ts` (bei Änderungen `PHOTO_CONSENT_VERSION` aufs neue Datum setzen). Kurztext: `/fotos`, alles ganz genau: `/datenschutz` (unten im Footer verlinkt).

## Zufallszahlen

Jede Runde: 8 verschiedene Zahlen von 1 bis 99 (`app/lib/numbers.ts`), gewürfelt vom Server mit kryptografischem Zufall (`crypto.getRandomValues`). Damit die Bestenliste fair bleibt, gibt es keine fast sortierten oder fast umgekehrten Reihen: höchstens 2 Zahlen schon richtig, mindestens 4 Tausche nötig, 7 bis 21 vertauschte Paare, höchstens 4 Zahlen schon aufsteigend nebeneinander. Geprüft mit 200.000 Runden: alle Werte gleich häufig, keine Position bevorzugt, keine Reihe doppelt (Tests in `tests/logic.test.ts`).

## Starten

**Alles mit Docker** (lokal): `./start-lokal.sh` (siehe „Notfall“ oben).

**Windows, ohne Docker**: Doppelklick auf `start-sortiermeister.bat`. Öffnet API und Website in zwei Fenstern und dann den Browser. Braucht das .NET 8 SDK und Node.js.

**Zum Entwickeln** (zwei Terminals):

```bash
# 1. API
cd RestAPI
dotnet run --urls http://localhost:8080

# 2. Website
cd SortiermeisterWeb/sortiermeister
npm install
npm run dev          # http://localhost:3000
```

Die Datenbank wird beim Start der API automatisch angelegt bzw. auf den neuesten Stand gebracht (Migrations).

## Tests

```bash
dotnet test                                   # alle C#-Tests (Models, Services, Controller)
cd SortiermeisterWeb/sortiermeister
npm test                                      # Spiellogik (Algorithmen, Zeit, Stufen)
npm run typecheck && npm run lint && npm run build
```

## Wo steht was? (Website)

```
app/
├── page.tsx                     Startseite
├── components/
│   ├── Bars.tsx                 Zahlen als Balken zeichnen (Spieler, Bot, Demo), Antippen + Drag & Drop
│   ├── SortingDemo.tsx          sich selbst sortierende Balken auf der Startseite
│   ├── SiteHeader.tsx           Kopfzeile mit Navigation
│   └── setup/SetupForm.tsx      Name, Stufe, Algorithmus wählen
├── game/
│   ├── page.tsx                 liest auf dem Server, ob Drag & Drop erlaubt ist
│   ├── GameView.tsx             Spielseite (nur Darstellung)
│   ├── useSortRace.ts           die komplette Spiellogik (Countdown, Bot, Sieg/Niederlage)
│   ├── algorithms/              Bubble Sort, Insertion Sort (liefern Schritt für Schritt)
│   └── components/              Bahn, Stoppuhr, Ergebnis-Fenster
├── leaderboard/                 Bestenliste mit Tab pro Stufe
├── algorithmen/                 6 Verfahren: ansehen, vergleichen, üben, O-Notation (learnSteps.ts)
├── fotos/                       Kurztext zur Foto-Zustimmung (Popup: components/setup/ConsentDialog.tsx)
├── admin/                       Admin-Panel: Bot-Algorithmen, Drag & Drop, Foto-Zustimmungen (Passwort: lib/adminAuth.ts)
├── datenschutz/                 ausführliche Datenschutzerklärung
├── contexts/SessionContext.tsx  wer spielt, mit welchen Einstellungen
└── lib/
    ├── difficulty.ts            DIE Liste der Stufen (Name + Bot-Tempo)
    ├── numbers.ts               Zahlen erzeugen, prüfen, tauschen
    ├── dragDrop.ts              Rechnen fürs Ziehen (welche Spalte, wie weit)
    ├── settings.ts              Admin-Einstellungen lesen/speichern (botAlgorithms, dragDrop)
    ├── time.ts                  Zeiten formatieren und lesen
    └── api/                     Aufrufe an die RestAPI
```

## Häufige Änderungen

**Bot-Tempo einer Stufe ändern**: im Admin-Panel unter „Bot-Tempo“ (gilt sofort ab der nächsten Runde). Der Standardwert steht in `app/lib/difficulty.ts` (`botStepMs`).

**Neue Stufe hinzufügen**:
1. Eintrag in `app/lib/difficulty.ts` (Website).
2. Wert im Enum `RestAPI/Models/Difficulty.cs` (gleicher Name wie `api` im Eintrag).
Keine Migration nötig, die Stufe wird als Text gespeichert.

**Neuer Algorithmus für den Bot**: Datei in `app/game/algorithms/` (Vorlage: `bubbleSort.ts`) und Eintrag in `app/game/algorithms/index.ts`.

**Datenbank-Spalte ändern**: Model anpassen, dann im Ordner `RestAPI`:
`dotnet ef migrations add <Name> -o Database/Migrations`

## Gelöste Probleme aus 2025

- `npm ci` brach ab (Paket `framer` passte nicht zu `framer-motion`, und es wurde gar nicht benutzt). Entfernt, Docker braucht kein `--legacy-peer-deps` mehr.
- Next.js 16.0.4 / React 19.2.0 hatten eine kritische Sicherheitslücke. Auf Next 16.5 / React 19.3 aktualisiert, `npm audit` ist sauber.
- Nach „Nochmal spielen“ konnten zwei Bots gleichzeitig laufen. Jede Runde hat jetzt eine eigene Nummer, alte Bot-Schritte hören auf.
- Man konnte während des Countdowns schon tauschen und nach dem Ende weiterklicken.
- Der Bot zeigte seinen letzten (sortierten) Zustand nie an.
- Die Bestenliste zeigte bei Zeiten über einer Minute nur die Sekunden.
- Easy- und Super-Hard-Zeiten standen in derselben Liste. Jetzt hat jede Stufe ihre eigene Kategorie.
- Beim Neuladen der Spielseite war die Session weg.
