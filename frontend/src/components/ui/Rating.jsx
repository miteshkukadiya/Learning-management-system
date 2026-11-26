import { FiStar } from 'react-icons/fi';

export default function Rating({ value = 0, count, size = 14, showValue = true, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      <span className="flex items-center gap-0.5 text-gold-400">
        {[1, 2, 3, 4, 5].map((i) => (
          <FiStar
            key={i}
            size={size}
            className={i <= Math.round(value) ? 'fill-gold-400 text-gold-400' : 'text-ink-900/15'}
          />
        ))}
      </span>
      {showValue && <span className="text-xs font-semibold text-ink-900">{value?.toFixed?.(1) ?? '0.0'}</span>}
      {typeof count === 'number' && <span className="text-xs text-ink-900/50">({count})</span>}
    </div>
  );
}
