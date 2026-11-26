const VARIANTS = {
  neutral: 'bg-ink-900/6 text-ink-900/70',
  cobalt: 'bg-cobalt-50 text-cobalt-600',
  gold: 'bg-gold-50 text-gold-600',
  success: 'bg-emerald-50 text-emerald-600',
  danger: 'bg-red-50 text-red-600',
};

export default function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${VARIANTS[variant]} ${className}`}>
      {children}
    </span>
  );
}
