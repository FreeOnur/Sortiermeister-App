/** GET /api/settings: was die Startseite wissen muss (nur lesen, öffentlich). */
import { NextResponse } from "next/server";
import { getBotAlgorithms } from "../../lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ botAlgorithms: await getBotAlgorithms() }, { headers: { "Cache-Control": "no-store" } });
}
