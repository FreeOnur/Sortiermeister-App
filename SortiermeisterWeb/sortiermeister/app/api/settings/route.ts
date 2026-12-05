/** GET /api/settings: was Startseite und Spiel wissen müssen (nur lesen, öffentlich). */
import { NextResponse } from "next/server";
import { getBotAlgorithms, getDragDrop } from "../../lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const [botAlgorithms, dragDrop] = await Promise.all([getBotAlgorithms(), getDragDrop()]);
  return NextResponse.json({ botAlgorithms, dragDrop }, { headers: { "Cache-Control": "no-store" } });
}
