import { useCallback, useEffect, useState } from "react";
import { eventsApi } from "../api/client";
import type { EventItem } from "../types";
import { EventCard } from "./EventCard";

interface EventListProps {
  onBook: (eventId: number, tickets: number) => void;
  refreshKey?: number;
}

/** Fetches and displays upcoming events with loading, error retry, and empty states. */
export function EventList({ onBook, refreshKey = 0 }: EventListProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      setEvents(await eventsApi.list());
    } catch {
      setError("Could not load upcoming events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(refreshKey > 0); }, [load, refreshKey]);

  if (loading) return <p role="status" className="text-sm text-slate-500">Loading events...</p>;
  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        <span>{error}</span>
        <button type="button" onClick={() => void load()} className="rounded-full bg-[#161922] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#161922]/90">
          Retry
        </button>
      </div>
    );
  }
  if (!events.length) {
    return <p className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center text-sm text-slate-500">No upcoming events yet.</p>;
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => <EventCard key={event.id} event={event} onBook={onBook} />)}
    </div>
  );
}
