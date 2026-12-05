/**
 * /game: liest auf dem Server, ob Drag & Drop im Admin-Panel erlaubt ist,
 * und gibt das an die eigentliche Spielseite (GameView, läuft im Browser) weiter.
 */
import GameView from "./GameView";
import { getDragDrop } from "../lib/settings";

// Einstellung kommt aus dem Admin-Panel: bei jedem Aufruf frisch lesen
export const dynamic = "force-dynamic";

export default async function GamePage() {
  return <GameView dragDrop={await getDragDrop()} />;
}
