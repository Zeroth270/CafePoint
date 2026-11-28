import { useState } from 'react';
import { Minus, Plus, Star, ChevronDown, ArrowRight } from 'lucide-react';

export function CategoryChip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-[40px] px-[18px] rounded-full text-[14px] font-semibold whitespace-nowrap flex-shrink-0 transition-colors ease-cafe ${
        active
          ? 'bg-[var(--accent)] text-[var(--ink)]'
          : 'bg-[var(--accent-soft)] text-[var(--ink)] hover:bg-[var(--accent)]'
      }`}
    >
      {children}
    </button>
  );
}

export function QuantityStepper({ value, onDecrement, onIncrement }) {
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={onDecrement}
        className="w-9 h-9 rounded-full bg-[var(--surface-muted)] text-[var(--ink)] inline-flex items-center justify-center transition-colors ease-cafe hover:bg-[var(--line)]"
      >
        <Minus size={15} strokeWidth={2} />
      </button>
      <span className="w-6 text-center text-[15px] font-bold text-[var(--ink)] tabular-nums">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={onIncrement}
        className="w-9 h-9 rounded-full bg-[var(--accent)] text-[var(--ink)] inline-flex items-center justify-center transition-transform ease-cafe hover:scale-105"
      >
        <Plus size={15} strokeWidth={2.2} />
      </button>
    </div>
  );
}

export function RatingPill({ value = '4.8', count }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface)] shadow-resting text-[13px] font-semibold text-[var(--ink)] tabular-nums">
      <Star size={14} className="fill-[var(--accent)] text-[var(--accent)]" />
      <span>{value}</span>
      {count && <span className="text-[var(--ink-faint)] font-normal">({count})</span>}
    </span>
  );
}

export function SegmentedTabs({ options, value, onChange }) {
  return (
    <div className="inline-flex w-full p-1 rounded-full bg-[var(--surface-muted)]">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`flex-1 py-2.5 px-4 rounded-full text-[14px] font-semibold transition-all ease-cafe ${
              active
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-resting'
                : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function StepAccordion({ number, title, body, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      className={`rounded-[20px] bg-[var(--surface)] border transition-colors ease-cafe ${
        open ? 'border-[var(--accent)]' : 'border-[var(--line)]'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full px-6 py-5 flex items-center gap-4 text-left"
      >
        <span className="text-[20px] font-bold text-[var(--ink-faint)] tabular-nums">{number}</span>
        <span className="flex-1 text-[16px] font-semibold text-[var(--ink)]">{title}</span>
        <ChevronDown
          size={18}
          strokeWidth={1.75}
          className={`text-[var(--ink-soft)] transition-transform ease-cafe ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="px-6 pb-5 pl-[60px] text-[14px] leading-[22px] text-[var(--ink-soft)] max-w-[60ch]">
          {body}
        </div>
      )}
    </div>
  );
}

export function FloatingCartBar({ items, total = 0, onClick }) {
  if (!items || items.length === 0) return null;
  const thumbs = items.filter((i) => i.imageUrl).slice(0, 3);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const safeTotal = Number(total || 0);

  return (
    <div className="fixed bottom-20 md:bottom-6 left-0 right-0 flex justify-center px-4 z-40 pointer-events-none">
      <button
        type="button"
        onClick={onClick}
        className={`pointer-events-auto group inline-flex items-center gap-4 h-[60px] pr-2.5 rounded-full bg-[var(--cta)] text-[var(--surface)] shadow-floating transition-transform ease-cafe hover:-translate-y-0.5 ${
          thumbs.length > 0 ? 'pl-3' : 'pl-6'
        }`}
      >
        {thumbs.length > 0 && (
          <div className="flex items-center -space-x-2.5 pl-1">
            {thumbs.map((t) => (
              <img
                key={t.id}
                src={t.imageUrl}
                alt={t.name}
                className="w-9 h-9 rounded-full object-cover border-2 border-[var(--cta)] bg-[var(--surface-muted)]"
              />
            ))}
          </div>
        )}
        <div className="text-left pr-2">
          <div className="text-[14px] font-semibold leading-tight">
            View Cart ({count})
          </div>
          <div className="text-[12px] text-[var(--ink-faint)] tabular-nums">
            ₹{safeTotal.toFixed(2)}
          </div>
        </div>
        <span className="w-10 h-10 rounded-full bg-[var(--surface)] text-[var(--ink)] flex items-center justify-center transition-transform ease-cafe group-hover:translate-x-1">
          <ArrowRight size={17} strokeWidth={2} />
        </span>
      </button>
    </div>
  );
}
