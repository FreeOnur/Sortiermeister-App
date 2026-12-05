/**
 * /game: liest auf dem Server die Admin-Einstellungen (Drag & Drop, Bot-Tempo)
 * und gibt das an die eigentliche Spielseite (GameView, läuft im Browser) weiter.
 */
import GameView from "./GameView";
import { getBotSpeeds, getDragDrop } from "../lib/settings";

// Einstellung kommt aus dem Admin-Panel: bei jedem Aufruf frisch lesen
export const dynamic = "force-dynamic";

export default async function GamePage() {
  const [dragDrop, botSpeeds] = await Promise.all([getDragDrop(), getBotSpeeds()]);
  return <GameView dragDrop={dragDrop} botSpeeds={botSpeeds} />;
}
