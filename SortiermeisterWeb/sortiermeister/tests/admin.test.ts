import { afterEach, describe, expect, it } from "vitest";
import { checkPassword, createToken, formatWhen, latestPerName, verifyToken, type ConsentEntry } from "../app/lib/adminAuth";

afterEach(() => {
  delete process.env.ADMIN_PASSWORD;
});

describe("Anmeldung für /zustimmungen", () => {
  it("ist ohne Passwort in der Umgebung komplett aus", () => {
    expect(checkPassword("")).toBe(false);
    expect(checkPassword("irgendwas")).toBe(false);
    expect(verifyToken(createToken().value)).toBe(false);
  });

  it("nimmt nur das richtige Passwort an", () => {
    process.env.ADMIN_PASSWORD = "geheim-12345";
    expect(checkPassword("geheim-12345")).toBe(true);
    expect(checkPassword("geheim-1234")).toBe(false);
    expect(checkPassword(undefined)).toBe(false);
  });

  it("akzeptiert nur echte, gültige Cookies", () => {
    process.env.ADMIN_PASSWORD = "geheim-12345";
    const { value } = createToken();
    expect(verifyToken(value)).toBe(true);
    const [expires, sig] = value.split(".");
    expect(verifyToken(`${Number(expires) + 99999999}.${sig}`)).toBe(false); // verlängert
    expect(verifyToken(`${Date.now() - 1}.${sig}`)).toBe(false); // abgelaufen
    expect(verifyToken("Quatsch")).toBe(false);
    process.env.ADMIN_PASSWORD = "anderes-passwort"; // Passwort geändert: alte Cookies ungültig
    expect(verifyToken(value)).toBe(false);
  });
});

describe("Liste der Zustimmungen", () => {
  const e = (id: number, name: string, given: boolean, decidedAt: string): ConsentEntry => ({ id, name, given, decidedAt, textVersion: "v" });

  it("nimmt pro Name die neueste Entscheidung, Groß-/Kleinschreibung egal", () => {
    const rows = latestPerName([
      e(1, "Onur", true, "2026-12-04T10:00:00"),
      e(2, "onur ", false, "2026-12-04T11:00:00"),
      e(3, "Anna", true, "2026-12-04T09:00:00"),
    ]);
    expect(rows.map((r) => [r.latest.name, r.latest.given, r.count])).toEqual([
      ["Anna", true, 1],
      ["onur ", false, 2],
    ]);
  });

  it("zeigt UTC-Zeiten der RestAPI in Wiener Zeit", () => {
    expect(formatWhen("2026-12-04T22:32:48.6104373")).toBe(
      new Date("2026-12-04T22:32:48.610Z").toLocaleString("de-AT", { timeZone: "Europe/Vienna", dateStyle: "short", timeStyle: "short" }),
    );
    expect(formatWhen("kaputt")).toBe("kaputt");
  });
});
