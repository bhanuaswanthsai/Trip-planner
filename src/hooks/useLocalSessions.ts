import { useCallback, useEffect, useState } from "react";
import { Itinerary } from "../schemas/itinerary";

const STORAGE_KEY = "trip-planner-sessions";

export interface SavedSession {
  id: string;
  destination: string;
  tripTitle: string;
  totalDays: number;
  savedAt: string;
  itinerary: Itinerary;
}

export function useLocalSessions() {
  const [sessions, setSessions] = useState<SavedSession[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSessions(JSON.parse(raw));
    } catch {
      setSessions([]);
    }
  }, []);

  const persist = useCallback((next: SavedSession[]) => {
    setSessions(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // quota exceeded — ignore
    }
  }, []);

  const saveSession = useCallback(
    (itinerary: Itinerary) => {
      const session: SavedSession = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        destination: itinerary.destination,
        tripTitle: itinerary.tripTitle,
        totalDays: itinerary.totalDays,
        savedAt: new Date().toISOString(),
        itinerary,
      };
      persist([session, ...sessions]);
      return session.id;
    },
    [sessions, persist]
  );

  const deleteSession = useCallback(
    (id: string) => {
      persist(sessions.filter((s) => s.id !== id));
    },
    [sessions, persist]
  );

  const loadSession = useCallback(
    (id: string): Itinerary | null => {
      const session = sessions.find((s) => s.id === id);
      return session?.itinerary ?? null;
    },
    [sessions]
  );

  return { sessions, saveSession, loadSession, deleteSession };
}
