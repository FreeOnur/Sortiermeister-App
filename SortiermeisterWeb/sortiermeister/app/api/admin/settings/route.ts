/** POST /api/admin/settings (Formular im Admin-Panel): Bot-Algorithmen speichern. Nur angemeldet. */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "../../../lib/adminAuth";
import { parseAlgorithmId, type AlgorithmId } from "../../../game/algorithms";
import { saveBotAlgorithms } from "../../../lib/settings";

const redirect = (to: string) => new NextResponse(null, { status: 303, headers: { Location: to } });

export async function POST(req: NextRequest) {
  if (!verifyToken(req.cookies.get(ADMIN_COOKIE)?.value)) return redirect("/admin");
  let ids: AlgorithmId[];
  try {
    ids = (await req.formData())
      .getAll("algo")
      .map((v) => parseAlgorithmId(String(v)))
      .filter((v): v is AlgorithmId => Boolean(v));
  } catch {
    return redirect("/admin?einstellungen=fehler");
  }
  if (ids.length === 0) return redirect("/admin?einstellungen=leer");
  try {
    await saveBotAlgorithms(ids);
    return redirect("/admin?einstellungen=ok");
  } catch {
    return redirect("/admin?einstellungen=fehler");
  }
}
