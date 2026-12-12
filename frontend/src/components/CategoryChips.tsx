interface CategoryChipsProps {
  categories: string[];
  selected: string;
  onSelect: (category: string) => void;
}

/** Pill filter row derived dynamically from loaded event categories plus All. */
export function CategoryChips({ categories, selected, onSelect }: CategoryChipsProps) {
  if (!categories.length) return null;

  return (
    <div role="group" aria-label="Filter by category" className="mb-5 flex flex-wrap gap-2">
      {["", ...categories].map((cat) => {
        const active = selected === cat;
        return (
          <button
            key={cat || "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(cat)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8532A] focus-visible:ring-offset-2 ${
              active
                ? "border-[#161922] bg-[#161922] text-white"
                : "border-[#E6E8EC] bg-white text-slate-700 hover:border-[#D0D5DD]"
            }`}
          >
            {cat || "All"}
          </button>
        );
      })}
    </div>
  );
}
