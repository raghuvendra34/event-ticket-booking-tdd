import { useState } from "react";
import type { EventItem } from "../types";
import { TicketStepper } from "./TicketStepper";

const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

interface EventCardProps {
  event: EventItem;
  onBook: (eventId: number, tickets: number) => void;
}

/** Displays a single event card with bounded ticket selection and booking trigger. */
export function EventCard({ event, onBook }: EventCardProps) {
  const [tickets, setTickets] = useState(1);
  const eventDate = new Date(event.event_time);
  const isStarted = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seats_available <= 0;
  const disabled = isStarted || isSoldOut;
  const statusLabel = isStarted ? "Started" : isSoldOut ? "Sold out" : null;
  const count = Math.min(tickets, Math.max(1, event.seats_available));

  return (
    <article className="flex flex-col justify-between rounded-3xl border border-[#E6E8EC] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:border-[#D0D5DD]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#F4F5F7] px-2.5 py-1 text-xs font-medium capitalize text-slate-600">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.event_code}</span>
        </div>

        <h3 className="mt-3 text-lg font-semibold tracking-tight text-[#161922]">{event.name}</h3>
        <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
        <time dateTime={event.event_time} className="mt-1 block text-xs text-slate-400">
          {dateFmt.format(eventDate)}
        </time>
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-[#F1F3F5] pt-4">
        <div>
          <p className="text-xl font-semibold tabular-nums text-[#161922]">${Number(event.price).toFixed(2)}</p>
          <p className={`mt-0.5 text-xs font-medium tabular-nums ${disabled ? "text-[#E8532A]" : "text-slate-500"}`}>
            {statusLabel ?? `${event.seats_available} ${event.seats_available === 1 ? "seat" : "seats"} left`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <TicketStepper value={count} max={event.seats_available} disabled={disabled} onChange={setTickets} />
          <button
            type="button"
            disabled={disabled}
            onClick={() => onBook(event.id, count)}
            className="rounded-full bg-[#161922] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#161922]/90 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {statusLabel ?? "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
