import { useEffect, useRef, useState } from "react";
import type { SearchFilters } from "../types";

const RANGE_KEYS = new Set(["start_date", "end_date", "min_price", "max_price"]);
const EMPTY_RANGE = { start_date: "", end_date: "", min_price: "", max_price: "" };

const omitKeys = (obj: SearchFilters, keys: Set<string>): SearchFilters =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.has(k)));

interface FilterBarProps {
  count: number;
  filters: SearchFilters;
  onChange: (next: SearchFilters) => void;
}

/** Page heading with live count, debounced text search, and date/price range filter popover. */
export function FilterBar({ count, filters, onChange }: FilterBarProps) {
  const [query, setQuery] = useState(filters.q ?? "");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    start_date: filters.start_date ?? "",
    end_date: filters.end_date ?? "",
    min_price: filters.min_price ?? "",
    max_price: filters.max_price ?? "",
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  useEffect(() => () => clearTimeout(timer.current), []);

  const activeRangeCount = [...RANGE_KEYS].filter((k) => filters[k as keyof SearchFilters]).length;

  const handleQueryChange = (value: string) => {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const base = omitKeys(filtersRef.current, new Set(["q"]));
      onChange(value.trim() ? { ...base, q: value.trim() } : base);
    }, 250);
  };

  const applyRange = () => {
    const range = Object.fromEntries(Object.entries(draft).filter(([, v]) => v));
    onChange({ ...omitKeys(filters, RANGE_KEYS), ...range });
    setOpen(false);
  };

  const clearRange = () => {
    setDraft(EMPTY_RANGE);
    onChange(omitKeys(filters, RANGE_KEYS));
    setOpen(false);
  };

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[#161922]">
          Upcoming events
        </h2>
        <span className="rounded-full bg-[#F1F3F5] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
          {count}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 sm:w-64 sm:flex-initial">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          >
            <path d="M14.5 14.5 18 18m-2-9a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search events, venues..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            className="h-11 w-full rounded-full border border-[#E6E8EC] bg-white pl-10 pr-4 text-sm text-[#161922] placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A]"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] ${
              activeRangeCount
                ? "border-[#161922] bg-[#161922] text-white"
                : "border-[#E6E8EC] bg-white text-[#161922] hover:border-[#D0D5DD]"
            }`}
          >
            Filters{activeRangeCount ? ` (${activeRangeCount})` : ""}
          </button>

          {open && (
            <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border border-[#E6E8EC] bg-white p-4 shadow-lg sm:w-80">
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["start_date", "From date", "date"],
                    ["end_date", "To date", "date"],
                    ["min_price", "Min price ($)", "number"],
                    ["max_price", "Max price ($)", "number"],
                  ] as const
                ).map(([key, label, type]) => (
                  <label key={key} className="block text-xs font-medium text-slate-600">
                    {label}
                    <input
                      type={type}
                      min={type === "number" ? "0" : undefined}
                      step={type === "number" ? "0.01" : undefined}
                      value={draft[key]}
                      onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-[#E6E8EC] px-2.5 py-1.5 text-sm text-[#161922] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A]"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={clearRange}
                  className="rounded-full border border-[#E6E8EC] px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:border-[#D0D5DD]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={applyRange}
                  className="rounded-full bg-[#161922] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#161922]/90"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
