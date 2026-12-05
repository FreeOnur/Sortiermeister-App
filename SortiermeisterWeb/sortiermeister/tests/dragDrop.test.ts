import { describe, expect, it } from "vitest";
import { clampOffset, DRAG_THRESHOLD, isDragStart, nearestIndex } from "../app/lib/dragDrop";
import { DEFAULT_DRAG_DROP, parseDragDrop } from "../app/lib/settings";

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
    expect(isDragStart(5, 5)).toBe(true);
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
