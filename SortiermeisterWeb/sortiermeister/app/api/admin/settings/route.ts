/**
 * POST /api/admin/settings (Formulare im Admin-Panel). Nur angemeldet.
 *  - bereich=bedienung: Drag & Drop im Spiel an/aus (Checkbox "dragDrop")
 *  - bereich=tempo:     Bot-Tempo pro Stufe in Sekunden (Felder "speed_easy" …), "reset" = Standard
 *  - sonst:             Bot-Algorithmen speichern (Checkboxen "algo")
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "../../../lib/adminAuth";
import { parseAlgorithmId, type AlgorithmId } from "../../../game/algorithms";
import {
  BOT_SPEED_MAX,
  BOT_SPEED_MIN,
  DEFAULT_BOT_SPEEDS,
  saveBotAlgorithms,
  resetBotSpeeds,
  saveBotSpeeds,
  saveDragDrop,
  type BotSpeeds,
} from "../../../lib/settings";
import { DIFFICULTIES } from "../../../lib/difficulty";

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

  if (form.get("bereich") === "tempo") {
    let speeds: BotSpeeds = { ...DEFAULT_BOT_SPEEDS };
    if (!form.get("reset")) {
      for (const d of DIFFICULTIES) {
        // Komma oder Punkt, Sekunden → ganze Millisekunden
        const ms = Math.round(Number(String(form.get(`speed_${d.id}`) ?? "").replace(",", ".")) * 1000);
        if (!Number.isFinite(ms) || ms < BOT_SPEED_MIN || ms > BOT_SPEED_MAX) return redirect("/admin?tempo=ungueltig");
        speeds = { ...speeds, [d.id]: ms };
      }
    }
    try {
      if (form.get("reset")) await resetBotSpeeds();
      else await saveBotSpeeds(speeds);
      return redirect("/admin?tempo=ok");
    } catch {
      return redirect("/admin?tempo=fehler");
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
