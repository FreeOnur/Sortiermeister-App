/** POST /api/admin/login (Formular von /zustimmungen). Max. 5 Versuche pro Minute und IP. */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, checkPassword, cookieOptions, createToken } from "../../../lib/adminAuth";
import { createRateLimit } from "../../../lib/rateLimit";

const tooMany = createRateLimit(5);
const redirect = (to: string) => new NextResponse(null, { status: 303, headers: { Location: to } });

export async function POST(req: NextRequest) {
  if (tooMany(req)) return redirect("/zustimmungen?fehler=warten");
  let password: unknown;
  try {
    password = (await req.formData()).get("password");
  } catch {
    return redirect("/zustimmungen?fehler=1");
  }
  if (!checkPassword(password)) return redirect("/zustimmungen?fehler=1");

  const token = createToken();
  const res = redirect("/zustimmungen");
  res.cookies.set(ADMIN_COOKIE, token.value, cookieOptions(token.maxAge));
  return res;
}
