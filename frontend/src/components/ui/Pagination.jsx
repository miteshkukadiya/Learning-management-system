import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

export default function Pagination({ page, pages, onPageChange, className = '' }) {
  if (!pages || pages <= 1) return null;

  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        aria-label="Previous page"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30"
      >
        <FiChevronLeft size={16} />
      </button>

      {Array.from({ length: pages }, (_, index) => index + 1)
        .filter((number) => number === 1 || number === pages || Math.abs(number - page) <= 1)
        .map((number, index, visible) => (
          <span key={number} className="flex items-center gap-2">
            {index > 0 && number - visible[index - 1] > 1 && <span className="px-1 text-ink-900/35">...</span>}
            <button
              type="button"
              onClick={() => onPageChange(number)}
              aria-label={`Page ${number}`}
              aria-current={number === page ? 'page' : undefined}
              className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${number === page ? 'bg-cobalt-500 text-white' : 'border border-ink-900/12 text-ink-900/60 hover:bg-ink-900/5'}`}
            >
              {number}
            </button>
          </span>
        ))}

      <button
        type="button"
        onClick={() => onPageChange(Math.min(pages, page + 1))}
        disabled={page >= pages}
        aria-label="Next page"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30"
      >
        <FiChevronRight size={16} />
      </button>
    </div>
  );
}
