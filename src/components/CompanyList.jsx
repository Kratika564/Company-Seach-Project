import ResultCard from './ResultCard.jsx';

const EXAMPLE_QUERIES = [
  { tag: 'Former name', label: 'Everline Foods Pvt Ltd', value: 'Everline Foods Pvt Ltd' },
  { tag: 'Typo', label: 'Chandka Textils', value: 'Chandka Textils' },
  { tag: 'CIN', label: 'U91543WB1991PTC100411', value: 'U91543WB1991PTC100411' },
];

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis-end');
  pages.push(totalPages);

  return pages;
}

export default function CompanyList({
  results,
  totalMatches,
  totalCompanies,
  query,
  hasActiveFilters,
  isSearching,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onResetAll,
  onSelectExample,
}) {
  const startItem = totalMatches === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(totalMatches, page * pageSize);
  const trimmedQuery = query.trim();

  function goToPage(nextPage) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    onPageChange(nextPage);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <section className="results-section" aria-live="polite">
      <div className="results-toolbar">
        <p className="results-summary tabular-nums">
          {totalMatches === 0 ? (
            <>No matching companies found</>
          ) : (
            <>
              Showing <strong>{startItem}–{endItem}</strong> of{' '}
              <strong>{totalMatches}</strong>{' '}
              {trimmedQuery ? (
                <>
                  {totalMatches === 1 ? 'match' : 'matches'} for{' '}
                  <span className="summary-query">&ldquo;{trimmedQuery}&rdquo;</span>
                </>
              ) : (
                <>
                  {totalMatches === 1 ? 'company' : 'companies'}
                  {totalMatches !== totalCompanies && ` (filtered from ${totalCompanies})`}
                </>
              )}
            </>
          )}
        </p>

        {isSearching && (
          <span className="updating-pill" role="status">
            <span className="updating-dot" aria-hidden="true" />
            Updating results&hellip;
          </span>
        )}
      </div>

      {totalMatches === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
              <path
                d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35M8.5 11h5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h2 className="empty-title">No companies found</h2>
          <p className="empty-description">
            {trimmedQuery
              ? `No registry records matched "${trimmedQuery}"${hasActiveFilters ? ' under the current filters' : ''}.`
              : 'No companies match the selected filters.'}{' '}
            Try a shorter keyword, a former company name, or a partial CIN.
          </p>

          {(trimmedQuery || hasActiveFilters) && (
            <button type="button" onClick={onResetAll} className="empty-reset-button">
              Clear search &amp; filters
            </button>
          )}

          <div className="example-queries">
            <span className="example-label">Try searching by</span>
            <div className="example-chips">
              {EXAMPLE_QUERIES.map((example) => (
                <button
                  key={example.value}
                  type="button"
                  onClick={() => onSelectExample(example.value)}
                  className="example-chip"
                >
                  <span className="example-chip-tag">{example.tag}</span>{' '}
                  <span>{example.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className={`company-list ${isSearching ? 'is-updating' : ''}`}>
            {isSearching && <div className="updating-bar" aria-hidden="true" />}
            {results.map((result) => (
              <ResultCard
                key={result.company.companyNumber}
                result={result}
                query={trimmedQuery}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
                className="page-button page-nav"
              >
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
                  <path
                    d="m10 4-4 4 4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Previous
              </button>

              <div className="page-numbers">
                {buildPageNumbers(page, totalPages).map((item) =>
                  typeof item === 'number' ? (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goToPage(item)}
                      className={`page-button tabular-nums ${item === page ? 'is-active' : ''}`}
                      aria-current={item === page ? 'page' : undefined}
                    >
                      {item}
                    </button>
                  ) : (
                    <span key={item} className="page-ellipsis" aria-hidden="true">
                      &hellip;
                    </span>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                disabled={page === totalPages}
                className="page-button page-nav"
              >
                Next
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
                  <path
                    d="m6 4 4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
