interface TicketStepperProps {
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}

/** Bounded integer ticket selector (1 to seats available). */
export function TicketStepper({ value, max, disabled = false, onChange }: TicketStepperProps) {
  const btn =
    "flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-[#161922] transition hover:bg-[#F1F3F5] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-[#E6E8EC] bg-white p-0.5">
      <button type="button" aria-label="Decrease tickets" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className={btn}>
        −
      </button>
      <span aria-label="Ticket count" className="min-w-6 text-center text-sm font-semibold tabular-nums text-[#161922]">
        {value}
      </span>
      <button type="button" aria-label="Increase tickets" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className={btn}>
        +
      </button>
    </div>
  );
}
