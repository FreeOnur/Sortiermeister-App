import { describe, expect, it } from "vitest";
import { checkWin, consumeRound, COUNTDOWN_MS, createRound, readRound } from "../app/lib/roundToken";
import { isSorted, swap, type Tile } from "../app/lib/numbers";
import { botFinishMs, botFinishStep } from "../app/game/botTiming";
import { bubbleSort } from "../app/game/algorithms/bubbleSort";

/** Züge, die die Zahlen sortieren (Selection Sort) */
function solve(tiles: Tile[]): [number, number][] {
  const swaps: [number, number][] = [];
  let t = tiles;
  for (let i = 0; i < t.length; i++) {
    let min = i;
    for (let j = i + 1; j < t.length; j++) if (t[j].value < t[min].value) min = j;
    if (min !== i) {
      swaps.push([i, min]);
      t = swap(t, i, min);
    }
  }
  expect(isSorted(t)).toBe(true);
  return swaps;
}

/** Menschlich verteilte Zeitpunkte: Tausche gleichmäßig bis kurz vor dem Ende */
const human = (swaps: unknown[], timeMs: number) => swaps.map((_, k) => Math.round((timeMs * (k + 1)) / (swaps.length + 0.2)));

describe("Fälschungssichere Runden", () => {
  const start = 1_000_000;

  it("echte Runde mit echter Zeit wird angenommen, Zeit vom Server begrenzt", () => {
    const { token, tiles } = createRound("Medium", "bubble", 3000, start);
    const round = readRound(token, start + 1000)!;
    expect(round).not.toBeNull();
    const swaps = solve(tiles);
    const end = start + COUNTDOWN_MS + 8000; // 8 s gespielt
    const ok = checkWin(round, swaps, 7900, end, human(swaps, 7900));
    expect(ok).toEqual({ ok: true, timeMs: 7900 }); // Browser etwas genauer: passt
    // Browser behauptet 1 s: Server misst 8 s → höchstens 400 ms Abzug
    expect(checkWin(round, swaps, 1000, end, human(swaps, 7600))).toEqual({ ok: true, timeMs: 7600 });
  });

  it("die 1-Sekunden-Fälschung klappt nicht mehr", () => {
    const { token, tiles } = createRound("Easy", "bubble", 3000, start);
    const round = readRound(token, start)!;
    // Sofort nach dem Countdown abgeschickt, wie ein Skript es tun würde
    const r = checkWin(round, solve(tiles), 1000, start + COUNTDOWN_MS + 1000, human(solve(tiles), 1000));
    expect(r.ok).toBe(false);
  });

  it("nicht sortiert, kaputte Züge oder verändertes Ticket = abgelehnt", () => {
    const { token, tiles } = createRound("Hard", "bubble", 3000, start);
    const round = readRound(token, start)!;
    const end = start + COUNTDOWN_MS + 20000;
    expect(checkWin(round, [[0, 1]], 20000, end).ok).toBe(isSorted(swap(tiles, 0, 1)));
    expect(checkWin(round, [[0, 99]], 20000, end).ok).toBe(false);
    expect(checkWin(round, "quatsch", 20000, end, []).ok).toBe(false);
    expect(checkWin(round, [], 20000, end, []).ok).toBe(false);

    const [data, mac] = token.split(".");
    const changed = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(data, "base64url").toString()), t: start + 60000 })).toString("base64url");
    expect(readRound(`${changed}.${mac}`, start + 70000)).toBeNull();
    expect(readRound("abc", start)).toBeNull();
    expect(readRound(token, start + 31 * 60 * 1000)).toBeNull(); // abgelaufen
  });

  it("jedes Ticket nur einmal", () => {
    const { token } = createRound("Medium", "bubble", 3000, start);
    const round = readRound(token, start)!;
    expect(consumeRound(round, start)).toBe(true);
    expect(consumeRound(round, start)).toBe(false);
  });
});

describe("Wer langsamer als der Bot war, kommt nicht rein", () => {
  const start = 2_000_000;

  it("Bot ist fertig, sobald seine Balken sortiert dastehen (nicht erst nach dem letzten Vergleich)", () => {
    const tiles = [2, 1, 3, 4, 5, 6, 7, 8].map((value, id) => ({ id, value }));
    const steps = [...bubbleSort(tiles)];
    // Nach dem ersten Tausch ist alles sortiert, Bubble Sort vergleicht aber noch weiter
    expect(steps.length).toBeGreaterThan(3);
    expect(botFinishStep("bubble", tiles)).toBe(1);
    expect(botFinishMs("bubble", tiles, 400)).toBe(400);
  });

  it("langsamer als der Bot = abgelehnt, schneller = angenommen", () => {
    const { token, tiles } = createRound("Hard", "bubble", 150, start);
    const round = readRound(token, start)!;
    const swaps = solve(tiles);
    const bot = botFinishMs("bubble", tiles, 150);
    const late = bot + 2000;
    expect(checkWin(round, swaps, late, start + COUNTDOWN_MS + late, human(swaps, late))).toEqual({ ok: false, reason: "Der Bot war schneller" });
    const early = Math.max(bot - 100, 0);
    const r = checkWin(round, swaps, early, start + COUNTDOWN_MS + early, human(swaps, early));
    // Schneller als der Bot: nur abgelehnt, wenn es für einen Menschen zu schnell war
    expect(r.ok || (r as { reason: string }).reason === "Zu schnell für einen Menschen").toBe(true);
  });
});

describe("Skript-Angriffe", () => {
  const start = 3_000_000;

  it("leichteste Runde aussuchen und genau die Mindestzeit abwarten bringt keinen Spitzenplatz", () => {
    const { token, tiles } = createRound("Easy", "bubble", 3000, start);
    const round = readRound(token, start)!;
    const swaps = solve(tiles);
    // Unter 1,2 Sekunden geht nie (jede Runde braucht mindestens 4 Tausche)
    const r = checkWin(round, swaps, 1100, start + COUNTDOWN_MS + 1100, human(swaps, 1100));
    expect(r.ok).toBe(false);
  });

  it("ein echter sehr schneller Spieler (1,9 s) kommt in die Bestenliste", () => {
    const { token, tiles } = createRound("Easy", "bubble", 3000, start);
    const round = readRound(token, start)!;
    const swaps = solve(tiles);
    const r = checkWin(round, swaps, 1900, start + COUNTDOWN_MS + 1900, human(swaps, 1900));
    expect(r).toEqual({ ok: true, timeMs: 1900 });
  });

  it("Tausche zu dicht hintereinander oder ohne Zeitpunkte = abgelehnt", () => {
    const { token, tiles } = createRound("Easy", "bubble", 3000, start);
    const round = readRound(token, start)!;
    const swaps = solve(tiles);
    const end = start + COUNTDOWN_MS + 6000;
    expect(checkWin(round, swaps, 6000, end).ok).toBe(false); // keine Zeitpunkte
    const burst = swaps.map((_, k) => 5000 + k * 20); // alles auf einmal am Ende
    expect(checkWin(round, swaps, 6000, end, burst).ok).toBe(false);
    expect(checkWin(round, swaps, 6000, end, human(swaps, 6000)).ok).toBe(true);
  });
});
