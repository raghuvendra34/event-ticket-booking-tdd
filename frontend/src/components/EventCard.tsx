import { useState } from "react";
import type { EventItem } from "../types";
import { TicketStepper } from "./TicketStepper";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

interface EventCardProps {
  event: EventItem;
  onBook: (eventId: number, tickets: number) => void;
}

/** Displays a single event as a perforated ticket-stub card with graded seat urgency. */
export function EventCard({ event, onBook }: EventCardProps) {
  const [tickets, setTickets] = useState(1);
  const eventDate = new Date(event.event_time);
  const isStarted = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seats_available <= 0;
  const disabled = isStarted || isSoldOut;
  const statusLabel = isStarted ? "Started" : isSoldOut ? "Sold out" : null;
  const count = Math.min(tickets, Math.max(1, event.seats_available));
  const unitPrice = Number(event.price);

  const badgeTone = isStarted
    ? "bg-slate-100 text-slate-500"
    : isSoldOut
      ? "bg-red-50 text-[#E8532A]"
      : event.seats_available <= 5
        ? "bg-amber-50 text-amber-800"
        : "bg-emerald-50 text-emerald-700";

  return (
    <article className="relative flex flex-col justify-between rounded-3xl border border-[#E6E8EC] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-[0_8px_20px_rgba(16,24,40,0.06)]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#F4F5F7] px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.event_code}</span>
        </div>

        <h3 className="mt-3 text-lg font-semibold tracking-tight text-[#161922]">{event.name}</h3>
        <p className="mt-1 text-sm text-[#5B6472]">{event.venue}</p>
        <time dateTime={event.event_time} className="mt-0.5 block text-xs text-slate-500">
          {dateFmt.format(eventDate)}
        </time>

        <span className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${badgeTone}`}>
          {statusLabel ?? `${event.seats_available} ${event.seats_available === 1 ? "seat" : "seats"} left`}
        </span>
      </div>

      <div className="relative -mx-6 my-5 border-t border-dashed border-[#E6E8EC]">
        <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-r border-[#E6E8EC] bg-[#F4F5F7]" />
        <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full border-l border-[#E6E8EC] bg-[#F4F5F7]" />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xl font-semibold tabular-nums text-[#161922]">{money.format(unitPrice)}</p>
          {count > 1 && !disabled && (
            <p className="text-xs font-medium tabular-nums text-slate-500">
              Total {money.format(unitPrice * count)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <TicketStepper value={count} max={event.seats_available} disabled={disabled} onChange={setTickets} />
          <button
            type="button"
            disabled={disabled}
            onClick={() => { onBook(event.id, count); setTickets(1); }}
            className="rounded-full bg-[#161922] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#161922]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {statusLabel ?? "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
