import { useCallback, useEffect, useState } from "react";
import { bookingsApi, eventsApi } from "../api/client";
import type { BookingItem, EventItem } from "../types";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

interface MyBookingsProps {
  onCancelled?: () => void;
}

/** Lists the signed-in user's bookings as ticket stubs with pre-start cancellation. */
export function MyBookings({ onCancelled }: MyBookingsProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [eventsById, setEventsById] = useState<Record<number, EventItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await bookingsApi.mine();
      setBookings(list);
      const ids = [...new Set(list.map((b) => b.event_id))];
      const settled = await Promise.allSettled(ids.map((id) => eventsApi.get(id)));
      setEventsById(
        Object.fromEntries(
          settled.flatMap((res) => (res.status === "fulfilled" ? [[res.value.id, res.value]] : []))
        )
      );
    } catch {
      setError("Could not load your bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleCancel = async (bookingId: number) => {
    setActionError("");
    setCancellingId(bookingId);
    try {
      const updated = await bookingsApi.cancel(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      onCancelled?.();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(detail || "Could not cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <p role="status" className="text-sm text-slate-500">Loading your bookings...</p>;
  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        <span>{error}</span>
        <button type="button" onClick={() => void load()} className="rounded-full bg-[#161922] px-4 py-1.5 text-xs font-semibold text-white">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5">
        <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[#161922]">My Bookings</h2>
        <span className="rounded-full bg-[#F1F3F5] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
          {bookings.length}
        </span>
      </div>

      {actionError && (
        <div role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {!bookings.length ? (
        <p className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center text-sm text-slate-500">
          No bookings yet. Discover upcoming events to reserve your first ticket.
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {bookings.map((booking) => {
            const event = eventsById[booking.event_id];
            const started = event ? new Date(event.event_time).getTime() <= Date.now() : false;
            const canCancel = booking.status === "CONFIRMED" && !started;

            return (
              <article
                key={booking.id}
                className="relative flex flex-col rounded-3xl border border-[#E6E8EC] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">Booking #{booking.id}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      booking.status === "CONFIRMED" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold tracking-tight text-[#161922]">
                  {event?.name ?? `Event #${booking.event_id}`}
                </h3>
                {event && <p className="mt-1 text-sm text-[#5B6472]">{event.venue}</p>}
                {event && (
                  <time dateTime={event.event_time} className="mt-0.5 block text-sm text-[#5B6472]">
                    {dateFmt.format(new Date(event.event_time))}
                  </time>
                )}

                <div className="relative -mx-6 my-5 border-t border-dashed border-[#E6E8EC]">
                  <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-r border-[#E6E8EC] bg-[#F7F8FA]" />
                  <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full border-l border-[#E6E8EC] bg-[#F7F8FA]" />
                </div>

                <div className="mt-auto flex items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tabular-nums text-[#161922]">{money.format(Number(booking.total_price))}</p>
                    <p className="text-xs tabular-nums text-slate-600">
                      {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} · Booked {dateFmt.format(new Date(booking.created_at))}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => void handleCancel(booking.id)}
                      className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                    </button>
                  ) : (
                    <span className="rounded-full bg-[#F4F5F7] px-3 py-1.5 text-xs font-medium text-slate-600">
                      {booking.status === "CANCELLED" ? "Cancelled" : "Event started"}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
