import { describe, expect, it } from "vitest";
import { checkWin, consumeRound, COUNTDOWN_MS, createRound, readRound } from "../app/lib/roundToken";
import { isSorted, swap, type Tile } from "../app/lib/numbers";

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

describe("Fälschungssichere Runden", () => {
  const start = 1_000_000;

  it("echte Runde mit echter Zeit wird angenommen, Zeit vom Server begrenzt", () => {
    const { token, tiles } = createRound("Medium", start);
    const round = readRound(token, start + 1000)!;
    expect(round).not.toBeNull();
    const swaps = solve(tiles);
    const end = start + COUNTDOWN_MS + 8000; // 8 s gespielt
    const ok = checkWin(round, swaps, 7900, end);
    expect(ok).toEqual({ ok: true, timeMs: 7900 }); // Browser etwas genauer: passt
    // Browser behauptet 1 s: Server misst 8 s → höchstens 400 ms Abzug
    expect(checkWin(round, swaps, 1000, end)).toEqual({ ok: true, timeMs: 7600 });
  });

  it("die 1-Sekunden-Fälschung klappt nicht mehr", () => {
    const { token, tiles } = createRound("Easy", start);
    const round = readRound(token, start)!;
    // Sofort nach dem Countdown abgeschickt, wie ein Skript es tun würde
    const r = checkWin(round, solve(tiles), 1000, start + COUNTDOWN_MS + 1000);
    expect(r.ok).toBe(false);
  });

  it("nicht sortiert, kaputte Züge oder verändertes Ticket = abgelehnt", () => {
    const { token, tiles } = createRound("Hard", start);
    const round = readRound(token, start)!;
    const end = start + COUNTDOWN_MS + 20000;
    expect(checkWin(round, [[0, 1]], 20000, end).ok).toBe(isSorted(swap(tiles, 0, 1)));
    expect(checkWin(round, [[0, 99]], 20000, end).ok).toBe(false);
    expect(checkWin(round, "quatsch", 20000, end).ok).toBe(false);
    expect(checkWin(round, [], 20000, end).ok).toBe(false);

    const [data, mac] = token.split(".");
    const changed = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(data, "base64url").toString()), t: start + 60000 })).toString("base64url");
    expect(readRound(`${changed}.${mac}`, start + 70000)).toBeNull();
    expect(readRound("abc", start)).toBeNull();
    expect(readRound(token, start + 31 * 60 * 1000)).toBeNull(); // abgelaufen
  });

  it("jedes Ticket nur einmal", () => {
    const { token } = createRound("Medium", start);
    const round = readRound(token, start)!;
    expect(consumeRound(round, start)).toBe(true);
    expect(consumeRound(round, start)).toBe(false);
  });
});
