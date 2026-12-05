import { describe, expect, it } from "vitest";
import { clampOffset, DRAG_THRESHOLD, dragThreshold, isDragStart, isTapAfterAll, nearestIndex } from "../app/lib/dragDrop";
import { DEFAULT_BOT_SPEEDS, DEFAULT_DRAG_DROP, formatBotSpeeds, parseBlockedNames, parseBotSpeeds, parseDragDrop } from "../app/lib/settings";

// 8 Spalten, 50 px breit, Mitten bei 25, 75, ... 375
const centers = Array.from({ length: 8 }, (_, i) => 25 + i * 50);

describe("Ziehen: über welcher Spalte ist der Finger?", () => {
  it("nimmt die Spalte mit der nächsten Mitte", () => {
    expect(nearestIndex(centers, 25)).toBe(0);
    expect(nearestIndex(centers, 60)).toBe(1);
    expect(nearestIndex(centers, 210)).toBe(4);
    expect(nearestIndex(centers, 374)).toBe(7);
  });

  it("außerhalb der Reihe zählt die äußerste Spalte", () => {
    expect(nearestIndex(centers, -500)).toBe(0);
    expect(nearestIndex(centers, 9999)).toBe(7);
  });
});

describe("Ziehen: Balken bleibt in der Reihe", () => {
  it("lässt normale Bewegungen durch", () => {
    expect(clampOffset(centers, 3, 40)).toBe(40);
    expect(clampOffset(centers, 3, -120)).toBe(-120);
  });

  it("begrenzt auf erste/letzte Spalte plus etwas Spielraum", () => {
    expect(clampOffset(centers, 3, -1000, 16)).toBe(-150 - 16);
    expect(clampOffset(centers, 3, 1000, 16)).toBe(200 + 16);
    expect(clampOffset([], 0, 50)).toBe(0);
  });
});

describe("Ziehen oder Antippen?", () => {
  it("kleines Zittern ist noch ein Tipp", () => {
    expect(isDragStart(2, 2)).toBe(false);
    expect(isDragStart(0, DRAG_THRESHOLD - 1)).toBe(false);
  });

  it("ab der Schwelle (in jede Richtung) ist es Ziehen", () => {
    expect(isDragStart(DRAG_THRESHOLD, 0)).toBe(true);
    expect(isDragStart(-30, 0)).toBe(true);
    expect(isDragStart(6, 6)).toBe(true);
  });
});

describe("Admin-Einstellung Drag & Drop", () => {
  it("ist standardmäßig an", () => {
    expect(DEFAULT_DRAG_DROP).toBe(true);
    expect(parseDragDrop(null)).toBe(true);
    expect(parseDragDrop(undefined)).toBe(true);
    expect(parseDragDrop("Quatsch")).toBe(true);
  });

  it("liest on/off", () => {
    expect(parseDragDrop("on")).toBe(true);
    expect(parseDragDrop("off")).toBe(false);
  });
});

describe("Tippen statt Ziehen", () => {
  it("Finger braucht mehr Bewegung als die Maus, bevor es Ziehen ist", () => {
    expect(dragThreshold("touch")).toBeGreaterThan(dragThreshold("mouse"));
    expect(isDragStart(12, 0, dragThreshold("touch"))).toBe(false); // wackeliger Tipp
    expect(isDragStart(12, 0, dragThreshold("mouse"))).toBe(true);
  });

  it("kurz gewackelt und gleich los = Tipp, lang festgehalten oder weit gezogen = kein Tipp", () => {
    expect(isTapAfterAll(20, 150)).toBe(true);
    expect(isTapAfterAll(20, 900)).toBe(false);
    expect(isTapAfterAll(80, 150)).toBe(false);
  });
});

describe("Bot-Tempo aus dem Admin-Panel", () => {
  it("liest gespeicherte Werte, Kaputtes wird Standard", () => {
    const s = parseBotSpeeds("easy:500,hard:9999,medium:abc,superhard:40,foo:1"); // superhard gibt es nicht mehr
    expect(s.easy).toBe(500);
    expect(s.hard).toBe(DEFAULT_BOT_SPEEDS.hard); // zu groß
    expect(s.medium).toBe(DEFAULT_BOT_SPEEDS.medium);
    expect(Object.keys(s)).toEqual(["easy", "medium", "hard"]);
  });

  it("nichts gespeichert = Standard, Hin und zurück bleibt gleich", () => {
    expect(parseBotSpeeds(null)).toEqual(DEFAULT_BOT_SPEEDS);
    expect(parseBotSpeeds(formatBotSpeeds(DEFAULT_BOT_SPEEDS))).toEqual(DEFAULT_BOT_SPEEDS);
  });
});

describe("Gesperrte Namen", () => {
  it("klein geschrieben, ohne Doppelte, Kaputtes = leer", () => {
    expect(parseBlockedNames('["Boss"," boss ","Mia",3]')).toEqual(["boss", "mia"]);
    expect(parseBlockedNames("kaputt")).toEqual([]);
    expect(parseBlockedNames(null)).toEqual([]);
  });
});
