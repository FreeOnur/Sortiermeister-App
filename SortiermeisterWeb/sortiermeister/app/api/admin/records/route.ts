/**
 * POST /api/admin/records (Formulare im Admin-Panel, Karte "Bestenliste"). Nur angemeldet.
 *  - aktion=loeschen,    id=…   : diesen einen Eintrag löschen
 *  - aktion=sperren,     name=… : alle Einträge dieses Namens löschen und den Namen sperren
 *  - aktion=entsperren,  name=… : Sperre aufheben
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "../../../lib/adminAuth";
import { getBlockedNames, nameKey, saveBlockedNames } from "../../../lib/settings";

const API_URL = process.env.API_URL || "http://localhost:8080";
const redirect = (status: string) =>
  new NextResponse(null, { status: 303, headers: { Location: `/admin?bestenliste=${status}#bestenliste` } });

export async function POST(req: NextRequest) {
  if (!verifyToken(req.cookies.get(ADMIN_COOKIE)?.value)) {
    return new NextResponse(null, { status: 303, headers: { Location: "/admin" } });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return redirect("fehler");
  }
  const action = form.get("aktion");
  const name = nameKey(String(form.get("name") ?? "")).slice(0, 40);

  try {
    if (action === "loeschen") {
      const id = Number(form.get("id"));
      if (!Number.isInteger(id) || id < 1) return redirect("fehler");
      const res = await fetch(`${API_URL}/api/WinnerRecord/${id}`, { method: "DELETE" });
      return redirect(res.ok || res.status === 404 ? "geloescht" : "fehler");
    }
    if (action === "sperren" && name) {
      const res = await fetch(`${API_URL}/api/WinnerRecord/by-name?${new URLSearchParams({ name })}`, { method: "DELETE" });
      if (!res.ok) return redirect("fehler");
      await saveBlockedNames([...(await getBlockedNames()), name]);
      return redirect("gesperrt");
    }
    if (action === "entsperren" && name) {
      await saveBlockedNames((await getBlockedNames()).filter((n) => n !== name));
      return redirect("entsperrt");
    }
  } catch {
    return redirect("fehler");
  }
  return redirect("fehler");
}
