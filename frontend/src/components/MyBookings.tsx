import { useCallback, useEffect, useState } from "react";
import { bookingsApi, eventsApi } from "../api/client";
import type { BookingItem, EventItem } from "../types";
import { formatDateTime, formatMoney, formatRelativeDays } from "../utils/format";

interface MyBookingsProps {
  onCancelled?: () => void;
}

/** Displays user bookings sorted soonest-first as 660px horizontal ticket stubs with modal cancel confirmation. */
export function MyBookings({ onCancelled }: MyBookingsProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [eventsById, setEventsById] = useState<Record<number, EventItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirming, setConfirming] = useState<BookingItem | null>(null);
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
        Object.fromEntries(settled.flatMap((res) => (res.status === "fulfilled" ? [[res.value.id, res.value]] : [])))
      );
    } catch {
      setError("Could not load your bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!confirming) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setConfirming(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  const handleCancel = async (bookingId: number) => {
    setActionError("");
    setCancellingId(bookingId);
    try {
      const updated = await bookingsApi.cancel(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      setConfirming(null);
      onCancelled?.();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(detail || "Could not cancel booking.");
      setConfirming(null);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div role="status" aria-busy="true" className="mx-auto max-w-[600px] space-y-4">
        <span className="sr-only">Loading your bookings...</span>
        {[0, 1].map((i) => <div key={i} className="h-44 animate-pulse rounded-3xl border border-[#E6E8EC] bg-white" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="mx-auto flex max-w-[600px] items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        <span>{error}</span>
        <button type="button" onClick={() => void load()} className="rounded-full bg-[#161922] px-4 py-1.5 text-xs font-semibold text-white">
          Retry
        </button>
      </div>
    );
  }

  const now = Date.now();
  const eventMs = (b: BookingItem) => (eventsById[b.event_id] ? new Date(eventsById[b.event_id].event_time).getTime() : Number.MAX_SAFE_INTEGER);
  const sorted = [...bookings].sort((a, b) => {
    const rank = (bk: BookingItem) => (bk.status === "CONFIRMED" && eventMs(bk) > now ? 0 : 1);
    return rank(a) - rank(b) || eventMs(a) - eventMs(b);
  });
  const confirmingEvent = confirming ? eventsById[confirming.event_id] : undefined;

  return (
    <div className="mx-auto max-w-[600px]">
      <div className="mb-5 flex items-center gap-2.5">
        <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[#161922]">My Bookings</h2>
        <span className="rounded-full bg-[#F1F3F5] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#475569]">
          {bookings.length}
        </span>
      </div>

      {actionError && (
        <div role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {!sorted.length ? (
        <p className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center text-sm text-[#5B6472]">
          No bookings yet. Discover upcoming events to reserve your first ticket.
        </p>
      ) : (
        <div className="space-y-4">
          {sorted.map((booking) => {
            const event = eventsById[booking.event_id];
            const isCancelled = booking.status === "CANCELLED";
            const started = event ? new Date(event.event_time).getTime() <= now : false;
            const canCancel = !isCancelled && !started;
            const relative = !isCancelled && event ? formatRelativeDays(event.event_time) : null;
            const unitPrice = booking.tickets > 0 ? Number(booking.total_price) / booking.tickets : 0;

            return (
              <article
                key={booking.id}
                className={`relative flex flex-col overflow-hidden rounded-3xl border border-[#E6E8EC] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:flex-row ${
                  isCancelled ? "bg-[#FAFBFD] opacity-75" : "bg-white"
                }`}
              >
                <div className="flex-1 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${isCancelled ? "bg-slate-200/80 text-[#475569]" : "bg-emerald-50 text-emerald-800"}`}>
                      {isCancelled ? "Cancelled" : "Confirmed"}
                    </span>
                    {relative && (
                      <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                        {relative}
                      </span>
                    )}
                  </div>

                  <h3 className={`mt-2.5 text-lg font-semibold tracking-tight ${isCancelled ? "text-[#475569] line-through" : "text-[#161922]"}`}>
                    {event?.name ?? `Event #${booking.event_id}`}
                  </h3>
                  {event && <p className="mt-1 text-sm text-[#5B6472]">{event.venue}</p>}
                  {event && (
                    <time dateTime={event.event_time} className="mt-0.5 block text-xs font-medium text-[#5B6472]">
                      {formatDateTime(event.event_time)}
                    </time>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B6472]">
                    <span className="font-mono font-medium text-[#334155]">Booking #{booking.id}</span>
                    {event && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-[#334155]">{event.event_code}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>Booked {formatDateTime(booking.created_at)}</span>
                  </div>
                </div>

                <div className="relative border-t border-dashed border-[#E6E8EC] sm:border-l sm:border-t-0">
                  <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full border border-[#E6E8EC] bg-[#F4F5F7] sm:-top-2 sm:left-1/2 sm:-translate-x-1/2" />
                  <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full border border-[#E6E8EC] bg-[#F4F5F7] sm:-bottom-2 sm:left-1/2 sm:right-auto sm:top-auto sm:-translate-x-1/2" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAFBFD]/60 p-5 sm:w-48 sm:flex-col sm:items-end sm:justify-between sm:p-6">
                  <div className="sm:text-right">
                    <p className="text-base font-semibold tabular-nums text-[#161922]">
                      {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                    </p>
                    <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 sm:justify-end">
                      <span className="text-lg font-semibold tabular-nums text-[#161922]">
                        {formatMoney(booking.total_price)}
                      </span>
                      {booking.tickets > 1 && (
                        <span className="text-xs font-medium tabular-nums text-[#5B6472]">
                          {formatMoney(unitPrice)} each
                        </span>
                      )}
                    </div>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      onClick={() => setConfirming(booking)}
                      className="rounded-full border border-[#E6E8EC] bg-white px-4 py-1.5 text-xs font-semibold text-[#475569] transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2"
                    >
                      Cancel
                    </button>
                  ) : !isCancelled ? (
                    <span className="rounded-full bg-[#F4F5F7] px-3 py-1 text-xs font-medium text-[#475569]">
                      Event started
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161922]/40 p-4 backdrop-blur-[1px]"
          onClick={() => setConfirming(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-[#E6E8EC] bg-white p-6 shadow-xl"
          >
            <h3 id="cancel-dialog-title" className="text-lg font-semibold text-[#161922]">
              Cancel Booking #{confirming.id}?
            </h3>
            <p className="mt-2 text-sm text-[#5B6472]">
              {confirming.tickets} {confirming.tickets === 1 ? "ticket" : "tickets"} will be returned to{" "}
              <strong className="font-semibold text-[#161922]">
                {confirmingEvent?.name ?? `Event #${confirming.event_id}`}
              </strong>
              .
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirming(null)}
                className="rounded-full border border-[#E6E8EC] bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F1F3F5] outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2"
              >
                Keep booking
              </button>
              <button
                type="button"
                disabled={cancellingId === confirming.id}
                onClick={() => void handleCancel(confirming.id)}
                className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {cancellingId === confirming.id ? "Cancelling..." : "Confirm cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
