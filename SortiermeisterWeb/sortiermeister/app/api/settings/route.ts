/** GET /api/settings: was Startseite und Spiel wissen müssen (nur lesen, öffentlich). */
import { NextResponse } from "next/server";
import { getBotAlgorithms, getBotSpeeds, getDragDrop } from "../../lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const [botAlgorithms, dragDrop, botSpeeds] = await Promise.all([getBotAlgorithms(), getDragDrop(), getBotSpeeds()]);
  return NextResponse.json({ botAlgorithms, dragDrop, botSpeeds, build: process.env.SM_BUILD }, { headers: { "Cache-Control": "no-store" } });
}
