"use client";
/**
 * Speichert, wer spielt und mit welchen Einstellungen (Name, Algorithmus, Stufe, Foto-Zustimmung).
 * Liegt zusätzlich im sessionStorage, damit ein Neuladen der Spielseite
 * den Spieler nicht zurück auf die Startseite wirft.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { parseAlgorithmId, type AlgorithmId } from "../game/algorithms";
import { parseDifficultyId, type DifficultyId } from "../lib/difficulty";

export type SessionData = {
  playerName: string;
  algorithm: AlgorithmId;
  difficulty: DifficultyId;
  /** true = Fotos erlaubt, false = abgelehnt. Muss vor dem Spiel gewählt werden. */
  photoConsent: boolean;
};

type SessionContextType = {
  session: SessionData | null;
  /** false, solange der gespeicherte Stand noch nicht gelesen wurde */
  ready: boolean;
  setSession: (data: SessionData) => void;
  clearSession: () => void;
};

const STORAGE_KEY = "sortiermeister:session:v3";
const SessionContext = createContext<SessionContextType | undefined>(undefined);

function readStored(): SessionData | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    const algorithm = parseAlgorithmId(raw?.algorithm);
    const difficulty = parseDifficultyId(raw?.difficulty);
    if (typeof raw?.playerName !== "string" || !algorithm || !difficulty || typeof raw?.photoConsent !== "boolean") return null;
    return { playerName: raw.playerName, algorithm, difficulty, photoConsent: raw.photoConsent };
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<SessionData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Erst im Browser lesen (sessionStorage gibt es auf dem Server nicht).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessionState(readStored());
    setReady(true);
  }, []);

  const setSession = useCallback((data: SessionData) => {
    setSessionState(data);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* privater Modus: dann eben nur im Speicher */
    }
  }, []);

  const clearSession = useCallback(() => {
    setSessionState(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  return (
    <SessionContext.Provider value={{ session, ready, setSession, clearSession }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession muss innerhalb von <SessionProvider> verwendet werden");
  return context;
}
