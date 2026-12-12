import { useCallback, useEffect, useRef, useState } from "react";
import { eventsApi } from "../api/client";
import type { EventItem } from "../types";
import { CategoryChips } from "./CategoryChips";
import { EventCard } from "./EventCard";

interface EventListProps {
  onBook: (eventId: number, tickets: number) => void;
  refreshKey?: number;
}

/** Fetches and displays upcoming events with dynamic category filtering and retry states. */
export function EventList({ onBook, refreshKey = 0 }: EventListProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const hasLoaded = useRef(false);

  const load = useCallback(async (activeCategory: string, silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const data = activeCategory ? await eventsApi.search({ category: activeCategory }) : await eventsApi.list();
      setEvents(data);
      if (!activeCategory) setCategories([...new Set(data.map((e) => e.category))].sort());
    } catch {
      setError("Could not load upcoming events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(category, hasLoaded.current);
    hasLoaded.current = true;
  }, [load, category, refreshKey]);

  if (loading) return <p role="status" className="text-sm text-slate-500">Loading events...</p>;
  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        <span>{error}</span>
        <button type="button" onClick={() => void load(category)} className="rounded-full bg-[#161922] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#161922]/90">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <CategoryChips categories={categories} selected={category} onSelect={setCategory} />
      {!events.length ? (
        <p className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center text-sm text-slate-500">No upcoming events yet.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => <EventCard key={event.id} event={event} onBook={onBook} />)}
        </div>
      )}
    </div>
  );
}
