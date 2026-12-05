/**
 * POST /api/admin/records (Formular im Admin-Panel): einen Eintrag der Bestenliste löschen. Nur angemeldet.
 * Feld "id" = Nummer des Eintrags.
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "../../../lib/adminAuth";

const API_URL = process.env.API_URL || "http://localhost:8080";
const redirect = (to: string) => new NextResponse(null, { status: 303, headers: { Location: to } });

export async function POST(req: NextRequest) {
  if (!verifyToken(req.cookies.get(ADMIN_COOKIE)?.value)) return redirect("/admin");
  let id = NaN;
  try {
    id = Number((await req.formData()).get("id"));
  } catch {
    // bleibt NaN
  }
  if (!Number.isInteger(id) || id < 1) return redirect("/admin?bestenliste=fehler#bestenliste");
  try {
    const res = await fetch(`${API_URL}/api/WinnerRecord/${id}`, { method: "DELETE" });
    return redirect(`/admin?bestenliste=${res.ok || res.status === 404 ? "geloescht" : "fehler"}#bestenliste`);
  } catch {
    return redirect("/admin?bestenliste=fehler#bestenliste");
  }
}
