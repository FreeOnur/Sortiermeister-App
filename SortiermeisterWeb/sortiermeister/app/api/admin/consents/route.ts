/** GET /api/admin/consents: alle Entscheidungen als CSV (für Excel). Nur angemeldet. */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, fetchConsents, formatWhen, verifyToken } from "../../../lib/adminAuth";

/** Zelle für CSV: in Anführungszeichen, und Formeln (=, +, -, @) entschärfen, damit Excel nichts ausführt. */
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export async function GET(req: NextRequest) {
  if (!verifyToken(req.cookies.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });
  }
  try {
    const rows = (await fetchConsents()).map((e) =>
      [cell(e.name), e.given ? "Ja" : "Nein", cell(formatWhen(e.decidedAt)), cell(e.textVersion)].join(";"),
    );
    // BOM, damit Excel die Umlaute richtig zeigt; Semikolon, weil Excel auf Deutsch das erwartet
    const csv = "\uFEFF" + ["Name;Fotos;Zeitpunkt;Textfassung", ...rows].join("\r\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="foto-zustimmungen.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Liste nicht erreichbar" }, { status: 502 });
  }
}
