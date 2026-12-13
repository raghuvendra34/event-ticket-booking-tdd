import { type FormEvent, useCallback, useEffect, useState } from "react";
import { eventsApi } from "../api/client";
import type { EventItem, EventPayload } from "../types";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const EMPTY = { event_code: "", name: "", venue: "", category: "", event_time: "", price: "", seats_available: "" };
type FormState = typeof EMPTY;

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const apiDetail = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || fallback;

interface AdminPanelProps {
  onChanged?: () => void;
}

/** Admin dashboard for creating, updating, deleting events, and adding seats. */
export function AdminPanel({ onChanged }: AdminPanelProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setEvents(await eventsApi.list());
    } catch {
      setError("Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const resetForm = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const payload: EventPayload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      event_time: new Date(form.event_time).toISOString(),
      price: form.price,
      seats_available: Number(form.seats_available),
    };
    try {
      if (editingId !== null) {
        const updated = await eventsApi.update(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === editingId ? updated : ev)));
      } else {
        const created = await eventsApi.create(payload);
        setEvents((prev) => [...prev, created]);
      }
      resetForm();
      onChanged?.();
    } catch (err) {
      setError(apiDetail(err, "Could not save event."));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      event_time: toLocalInput(ev.event_time),
      price: String(ev.price),
      seats_available: String(ev.seats_available),
    });
  };

  const handleAddSeats = async (id: number) => {
    const seats = Number.parseInt(seatInputs[id] ?? "", 10);
    if (!Number.isInteger(seats) || seats < 1) return setError("Seats to add must be a whole number of at least 1.");
    setError("");
    try {
      const updated = await eventsApi.addSeats(id, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === id ? updated : ev)));
      setSeatInputs((prev) => ({ ...prev, [id]: "" }));
      onChanged?.();
    } catch (err) {
      setError(apiDetail(err, "Could not add seats."));
    }
  };

  const handleDelete = async (id: number) => {
    setError("");
    try {
      await eventsApi.remove(id);
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
      if (editingId === id) resetForm();
      onChanged?.();
    } catch (err) {
      setError(apiDetail(err, "Could not delete event."));
    }
  };

  const fields: [keyof FormState, string, string, string?][] = [
    ["event_code", "Event code", "text", "EVT-301"],
    ["name", "Name", "text", "Indie Rock Night"],
    ["venue", "Venue", "text", "Civic Hall"],
    ["category", "Category", "text", "concert, conference, sports, theatre"],
    ["event_time", "Date & time", "datetime-local"],
    ["price", "Price ($)", "number", "49.50"],
    ["seats_available", "Seats available", "number", "100"],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[#161922]">Admin Console</h2>
        <span className="rounded-full bg-[#F1F3F5] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
          {events.length}
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="rounded-3xl border border-[#E6E8EC] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#161922]">
            {editingId !== null ? `Edit event #${editingId}` : "Create event"}
          </h3>
          {editingId !== null && (
            <button type="button" onClick={resetForm} className="text-xs font-medium text-slate-600 hover:underline">
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {fields.map(([key, label, type, placeholder]) => (
            <label key={key} className="block text-xs font-medium text-slate-600">
              {label}
              <input
                required
                type={type}
                placeholder={placeholder}
                min={type === "number" ? "0" : undefined}
                step={key === "price" ? "0.01" : key === "seats_available" ? "1" : undefined}
                value={form[key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#E6E8EC] px-3 py-2 text-sm text-[#161922] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A]"
              />
            </label>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-[#161922] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#161922]/90 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId !== null ? "Save changes" : "Create event"}
          </button>
        </div>
      </form>

      {loading ? (
        <p role="status" className="text-sm text-slate-500">Loading events...</p>
      ) : !events.length ? (
        <p className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center text-sm text-slate-500">No upcoming events to manage.</p>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <article
              key={ev.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] md:flex-row md:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[#334155]">{ev.event_code}</span>
                  <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">{ev.category}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
                    {ev.seats_available} seats
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[#161922]">{ev.name}</h3>
                <p className="text-xs text-slate-600">
                  {ev.venue} · {dateFmt.format(new Date(ev.event_time))} · {money.format(Number(ev.price))}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="1"
                  step="1"
                  aria-label={`Add seats for ${ev.name}`}
                  placeholder="Seats"
                  value={seatInputs[ev.id] ?? ""}
                  onChange={(e) => setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))}
                  className="w-20 rounded-full border border-[#E6E8EC] px-3 py-1.5 text-xs text-[#161922] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A]"
                />
                <button
                  type="button"
                  onClick={() => void handleAddSeats(ev.id)}
                  className="rounded-full border border-[#E6E8EC] px-3.5 py-1.5 text-xs font-semibold text-[#161922] hover:bg-[#F1F3F5]"
                >
                  + Add seats
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(ev)}
                  className="rounded-full border border-[#E6E8EC] px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#F1F3F5]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(ev.id)}
                  className="rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
