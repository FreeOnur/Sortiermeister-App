import type { Metadata } from "next";
import Leaderboard from "./components/Leaderboard";
import { parseDifficultyId } from "../lib/difficulty";

export const metadata: Metadata = { title: "Bestenliste" };

/** /leaderboard?stufe=hard → nur die Kategorie Hard. Ohne ?stufe → alle Kategorien. */
export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ stufe?: string }> }) {
  const { stufe } = await searchParams;
  return <Leaderboard difficulty={parseDifficultyId(stufe)} />;
}
