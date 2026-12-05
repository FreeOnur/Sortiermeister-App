/**
 * POST /api/admin/settings (Formulare im Admin-Panel). Nur angemeldet.
 *  - bereich=bedienung: Drag & Drop im Spiel an/aus (Checkbox "dragDrop")
 *  - sonst:             Bot-Algorithmen speichern (Checkboxen "algo")
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "../../../lib/adminAuth";
import { parseAlgorithmId, type AlgorithmId } from "../../../game/algorithms";
import { saveBotAlgorithms, saveDragDrop } from "../../../lib/settings";

const redirect = (to: string) => new NextResponse(null, { status: 303, headers: { Location: to } });

export async function POST(req: NextRequest) {
  if (!verifyToken(req.cookies.get(ADMIN_COOKIE)?.value)) return redirect("/admin");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return redirect("/admin?einstellungen=fehler");
  }

  if (form.get("bereich") === "bedienung") {
    try {
      await saveDragDrop(form.get("dragDrop") === "on");
      return redirect("/admin?bedienung=ok");
    } catch {
      return redirect("/admin?bedienung=fehler");
    }
  }

  const ids: AlgorithmId[] = form
    .getAll("algo")
    .map((v) => parseAlgorithmId(String(v)))
    .filter((v): v is AlgorithmId => Boolean(v));
  if (ids.length === 0) return redirect("/admin?einstellungen=leer");
  try {
    await saveBotAlgorithms(ids);
    return redirect("/admin?einstellungen=ok");
  } catch {
    return redirect("/admin?einstellungen=fehler");
  }
}
