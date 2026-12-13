import { useCallback, useEffect, useRef, useState } from "react";
import { eventsApi } from "../api/client";
import type { EventItem, SearchFilters } from "../types";
import { CategoryChips } from "./CategoryChips";
import { EventCard } from "./EventCard";
import { FilterBar } from "./FilterBar";

interface EventListProps {
  onBook: (eventId: number, tickets: number) => void;
  refreshKey?: number;
}

/** Fetches and displays upcoming events with search, range filters, and dynamic category chips. */
export function EventList({ onBook, refreshKey = 0 }: EventListProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const hasLoaded = useRef(false);

  const hasFilters = Object.keys(filters).length > 0;

  const load = useCallback(async (active: SearchFilters, silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const filtering = Object.keys(active).length > 0;
      const data = filtering ? await eventsApi.search(active) : await eventsApi.list();
      setEvents(data);
      if (!filtering) setCategories([...new Set(data.map((e) => e.category))].sort());
    } catch {
      setError("Could not load upcoming events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filters, hasLoaded.current);
    hasLoaded.current = true;
  }, [load, filters, refreshKey]);

  const handleCategorySelect = (category: string) =>
    setFilters(({ category: _, ...rest }) => (category ? { ...rest, category } : rest));

  if (loading) return (<div role="status" aria-busy="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><span className="sr-only">Loading events...</span>{[0, 1, 2].map((i) => <div key={i} className="h-64 animate-pulse rounded-3xl border border-[#E6E8EC] bg-white p-5" />)}</div>);
  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        <span>{error}</span>
        <button type="button" onClick={() => void load(filters)} className="rounded-full bg-[#161922] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#161922]/90">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <FilterBar count={events.length} filters={filters} onChange={setFilters} />
      <CategoryChips categories={categories} selected={filters.category ?? ""} onSelect={handleCategorySelect} />
      {!events.length ? (
        <p className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center text-sm text-slate-500">
          {hasFilters ? "No events match your filters." : "No upcoming events yet."}
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => <EventCard key={event.id} event={event} onBook={onBook} />)}
        </div>
      )}
    </div>
  );
}
