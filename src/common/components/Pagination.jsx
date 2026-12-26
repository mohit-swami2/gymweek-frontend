import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ meta, onPageChange }) {
  if (meta?.total == null) return null;

  const page = meta.page || 1;
  const totalPages = meta.totalPages || 1;
  const showNav = totalPages > 1;
  const limit = meta.limit;
  const start = limit ? (page - 1) * limit + 1 : null;
  const end = limit ? Math.min(page * limit, meta.total) : null;

  const pages = [];
  if (showNav) {
    const first = Math.max(1, Math.min(page - 1, totalPages - 2));
    const last = Math.min(totalPages, first + 2);
    for (let p = first; p <= last; p += 1) pages.push(p);
  }

  return (
    <nav className="admin-pagination" aria-label="Pagination">
      <span>
        {limit && meta.total > 0 && start <= meta.total
          ? `Showing ${start}–${end} of ${meta.total}`
          : `${meta.total} record${meta.total === 1 ? '' : 's'}`}
        {showNav && !limit ? ` · Page ${page} of ${totalPages}` : ''}
      </span>
      {showNav && (
        <div className="admin-pagination__nav">
          <button type="button" className="btn-icon" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
            <ChevronLeft size={16} />
          </button>
          {pages[0] > 1 && <span className="admin-pagination__ellipsis" aria-hidden="true">…</span>}
          {pages.map((p) => (
            <button
              type="button"
              key={p}
              className={`btn-icon admin-pagination__page${p === page ? ' admin-pagination__page--active' : ''}`}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
              onClick={() => { if (p !== page) onPageChange(p); }}
            >
              {p}
            </button>
          ))}
          {pages[pages.length - 1] < totalPages && <span className="admin-pagination__ellipsis" aria-hidden="true">…</span>}
          <button type="button" className="btn-icon" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </nav>
  );
}
