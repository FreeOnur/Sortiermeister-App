/** POST /api/admin/login (Formular von /admin). Max. 5 Versuche pro Minute und IP. */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, checkPassword, cookieOptions, createToken } from "../../../lib/adminAuth";
import { createRateLimit } from "../../../lib/rateLimit";

const tooMany = createRateLimit(5);
const redirect = (to: string) => new NextResponse(null, { status: 303, headers: { Location: to } });

export async function POST(req: NextRequest) {
  if (tooMany(req)) return redirect("/admin?fehler=warten");
  let password: unknown;
  try {
    password = (await req.formData()).get("password");
  } catch {
    return redirect("/admin?fehler=1");
  }
  if (!checkPassword(password)) return redirect("/admin?fehler=1");

  const token = createToken();
  const res = redirect("/admin");
  res.cookies.set(ADMIN_COOKIE, token.value, cookieOptions(token.maxAge));
  return res;
}
