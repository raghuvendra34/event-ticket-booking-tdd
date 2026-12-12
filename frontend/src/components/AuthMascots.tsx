interface AuthMascotsProps {
  look: { x: number; y: number };
  peeking: boolean;
  avert: boolean;
  hasError: boolean;
}

const Eye = ({ cx, cy, px, py, dark = false }: { cx: number; cy: number; px: number; py: number; dark?: boolean }) => (
  <g>
    <circle cx={cx} cy={cy} r={dark ? 4.5 : 5.5} fill={dark ? "#161922" : "#FFFFFF"} />
    <circle cx={cx + px} cy={cy + py} r={dark ? 2.1 : 2.6} fill={dark ? "#FFFFFF" : "#161922"} className="transition-all duration-150" />
  </g>
);

/** Original Evently ticket-pass mascots that track the pointer, lean in while typing, and avert gaze on password reveal. */
export function AuthMascots({ look, peeking, avert, hasError }: AuthMascotsProps) {
  const px = avert ? -3.2 : peeking ? 3.2 : look.x * 2.8;
  const py = avert ? -1 : peeking ? 0.5 : look.y * 2.2;
  const lean = avert ? "translateX(-6px) skewX(3deg)" : peeking ? "translateX(6px) skewX(-3deg)" : "translateX(0px)";

  return (
    <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-[#F4F5F7] p-8 select-none">
      <svg viewBox="0 0 300 240" className="w-full max-w-[270px] overflow-visible" aria-hidden="true">
        {/* Back tall slate-blue ticket pass */}
        <g style={{ transform: lean, transformOrigin: "135px 220px" }} className="transition-transform duration-300 ease-out">
          <path d="M98 44 h68 a12 12 0 0 1 12 12 v50 a10 10 0 0 0 0 20 v94 h-92 v-94 a10 10 0 0 0 0-20 v-50 a12 12 0 0 1 12-12 Z" fill="#5B82B8" />
          <Eye cx={120} cy={80} px={px} py={py} />
          <Eye cx={144} cy={80} px={px} py={py} />
          <path d={hasError ? "M126 98 q6-5 12 0" : "M126 95 q6 5 12 0"} stroke="#161922" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>

        {/* Middle obsidian VIP pass */}
        <g style={{ transform: lean, transformOrigin: "180px 220px" }} className="transition-transform duration-300 ease-out">
          <rect x="152" y="102" width="54" height="118" rx="14" fill="#161922" />
          <Eye cx={170} cy={128} px={px} py={py} />
          <Eye cx={190} cy={128} px={px} py={py} />
        </g>

        {/* Front-left vermilion dome */}
        <g style={{ transform: avert ? "translateX(-3px)" : peeking ? "translateX(3px)" : "none" }} className="transition-transform duration-300 ease-out">
          <path d="M40 220 a66 66 0 0 1 132 0 Z" fill="#E8532A" />
          <Eye cx={94} cy={176} px={px * 0.8} py={py * 0.8} dark />
          <Eye cx={118} cy={176} px={px * 0.8} py={py * 0.8} dark />
          <path d={hasError ? "M100 194 h12" : "M99 190 q7 7 14 0"} stroke="#161922" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>

        {/* Front-right amber ticket stub */}
        <g style={{ transform: avert ? "translateX(-4px)" : peeking ? "translateX(4px)" : "none" }} className="transition-transform duration-300 ease-out">
          <path d="M188 220 v-54 a28 28 0 0 1 56 0 v54 Z" fill="#F2B705" />
          <Eye cx={208} cy={166} px={px * 0.8} py={py * 0.8} dark />
          <Eye cx={226} cy={166} px={px * 0.8} py={py * 0.8} dark />
          <line x1={avert ? 202 : 210} y1="184" x2={avert ? 220 : 228} y2="184" stroke="#161922" strokeWidth="2.5" strokeLinecap="round" className="transition-all duration-200" />
        </g>
      </svg>
      <p className="mt-4 text-xs font-medium text-slate-400">
        {avert ? "Looking away while password is visible" : "Real-time seat locking · Evently"}
      </p>
    </div>
  );
}
