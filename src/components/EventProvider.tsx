"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface EventSummary {
  id: number;
  name: string;
  honoree: string;
  date: string;
  time: string;
  venue: string;
  dressCode: string;
  contact1: string;
  contact2: string;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  guestCount: number;
  checkedInCount: number;
}

interface EventContextValue {
  events: EventSummary[];
  currentEventId: number | null;
  currentEvent: EventSummary | null;
  loading: boolean;
  setCurrentEventId: (id: number) => void;
  refresh: () => Promise<void>;
}

const STORAGE_KEY = "mary_current_event_id";

const EventContext = createContext<EventContextValue | null>(null);

export function EventProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [currentEventId, setCurrentEventIdState] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const setCurrentEventId = useCallback((id: number) => {
    setCurrentEventIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      // localStorage unavailable (private mode, etc.) — selection just won't persist across reloads
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events");
      if (!res.ok) return;
      const data = await res.json();
      const list: EventSummary[] = data.events || [];
      setEvents(list);

      setCurrentEventIdState((prev) => {
        if (prev && list.some((e) => e.id === prev)) return prev;

        let stored: number | null = null;
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          stored = raw ? Number(raw) : null;
        } catch {
          stored = null;
        }
        if (stored && list.some((e) => e.id === stored)) return stored;

        const active = list.find((e) => e.status === "ACTIVE");
        const fallback = active || list[0];
        return fallback ? fallback.id : null;
      });
    } catch (err) {
      console.error("Failed to load events:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const currentEvent = events.find((e) => e.id === currentEventId) || null;

  return (
    <EventContext.Provider
      value={{ events, currentEventId, currentEvent, loading, setCurrentEventId, refresh }}
    >
      {children}
    </EventContext.Provider>
  );
}

export function useEvent() {
  const ctx = useContext(EventContext);
  if (!ctx) {
    throw new Error("useEvent must be used within an EventProvider");
  }
  return ctx;
}
