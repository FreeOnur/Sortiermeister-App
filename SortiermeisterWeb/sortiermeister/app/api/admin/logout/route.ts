/** POST /api/admin/logout: Cookie löschen, zurück zur Anmeldung. */
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, cookieOptions } from "../../../lib/adminAuth";

export async function POST() {
  const res = new NextResponse(null, { status: 303, headers: { Location: "/zustimmungen" } });
  res.cookies.set(ADMIN_COOKIE, "", cookieOptions(0));
  return res;
}
