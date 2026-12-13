import { useState } from "react";
import type { EventItem } from "../types";
import { formatDateTime, formatMoney } from "../utils/format";
import { TicketStepper } from "./TicketStepper";

const CATEGORY_STRIP: Record<string, string> = {
  conference: "bg-[#5B5BD6]",
  sports: "bg-[#2A9D8F]",
  concert: "bg-[#9B5DE5]",
  theatre: "bg-[#64748B]",
};

interface EventCardProps {
  event: EventItem;
  onBook: (eventId: number, tickets: number) => void;
}

/** Displays an upcoming event as a category-accented perforated ticket card. */
export function EventCard({ event, onBook }: EventCardProps) {
  const [tickets, setTickets] = useState(1);
  const eventDate = new Date(event.event_time);
  const isStarted = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seats_available <= 0;
  const disabled = isStarted || isSoldOut;
  const statusLabel = isStarted ? "Started" : isSoldOut ? "Sold out" : null;
  const count = Math.min(tickets, Math.max(1, event.seats_available));
  const unitPrice = Number(event.price);
  const strip = CATEGORY_STRIP[event.category.toLowerCase()] ?? "bg-[#64748B]";

  const badgeTone = isStarted
    ? "bg-slate-100 text-[#475569]"
    : isSoldOut
      ? "bg-red-50 text-[#E8532A]"
      : event.seats_available <= 3
        ? "bg-red-50 text-red-700"
        : event.seats_available <= 10
          ? "bg-amber-50 text-amber-800"
          : "bg-[#F4F5F7] text-[#475569]";

  return (
    <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-[0_8px_20px_rgba(16,24,40,0.06)]">
      <div>
        <div aria-hidden="true" className={`-mx-5 -mt-5 mb-4 h-1 ${strip}`} />
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-xs font-medium capitalize text-[#475569]">
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${strip}`} />
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-[#334155]">{event.event_code}</span>
        </div>

        <h3 className="mt-2.5 text-lg font-semibold leading-snug tracking-tight text-[#161922]">{event.name}</h3>
        <p className="mt-1 text-sm text-[#5B6472]">{event.venue}</p>
        <time dateTime={event.event_time} className="mt-0.5 block text-xs font-medium text-[#5B6472]">
          {formatDateTime(eventDate)}
        </time>

        <span className={`mt-2.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${badgeTone}`}>
          {isStarted ? "Event started" : isSoldOut ? "0 seats left" : `${event.seats_available} ${event.seats_available === 1 ? "seat" : "seats"} left`}
        </span>
      </div>

      <div className="relative -mx-5 my-4 border-t border-dashed border-[#E6E8EC]">
        <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full border border-[#E6E8EC] bg-[#F4F5F7]" />
        <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full border border-[#E6E8EC] bg-[#F4F5F7]" />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-lg font-semibold tabular-nums text-[#161922]">{formatMoney(unitPrice)}</p>
          {count > 1 && !disabled && (
            <p className="text-xs font-medium tabular-nums text-[#5B6472]">
              Total {formatMoney(unitPrice * count)}
            </p>
          )}
        </div>

        <div className={`flex items-center gap-1.5 ${disabled ? "flex-1 justify-end" : "shrink-0"}`}>
          {!disabled && <TicketStepper value={count} max={event.seats_available} onChange={setTickets} />}
          <button
            type="button"
            disabled={disabled}
            onClick={() => { onBook(event.id, count); setTickets(1); }}
            className={`rounded-full bg-[#161922] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#161922]/90 outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-[#475569] ${
              disabled ? "w-full max-w-[176px]" : ""
            }`}
          >
            {statusLabel ?? "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
