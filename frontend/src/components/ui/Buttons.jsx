import { ArrowRight } from 'lucide-react';

export function PrimaryButton({ children, withArrow = false, className = '', ...props }) {
  return (
    <button
      className={`group inline-flex items-center justify-center gap-3 h-[56px] rounded-full bg-[var(--cta)] text-[var(--surface)] font-semibold text-[15px] px-7 transition-all ease-cafe hover:opacity-95 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed ${withArrow ? 'pr-3' : ''} ${className}`}
      {...props}
    >
      <span>{children}</span>
      {withArrow && (
        <span className="w-9 h-9 rounded-full bg-[var(--surface)] text-[var(--ink)] flex items-center justify-center transition-transform ease-cafe group-hover:translate-x-1">
          <ArrowRight size={16} strokeWidth={2} />
        </span>
      )}
    </button>
  );
}

export function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 h-[56px] rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold text-[15px] px-7 transition-all ease-cafe hover:bg-[var(--surface-muted)] disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function AccentButton({ children, className = '', ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 h-[56px] rounded-full bg-[var(--accent)] text-[var(--ink)] font-semibold text-[15px] px-7 transition-all ease-cafe hover:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({ children, label, className = '', ...props }) {
  return (
    <button
      aria-label={label}
      className={`w-12 h-12 rounded-full bg-[var(--surface)] text-[var(--ink)] shadow-resting inline-flex items-center justify-center transition-all ease-cafe hover:bg-[var(--accent-soft)] disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
