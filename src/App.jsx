import CompanyList from './components/CompanyList.jsx';
import FilterBar from './components/FilterBar.jsx';
import SearchBar from './components/SearchBar.jsx';
import { useCompanySearch } from './hooks/useCompanySearch.js';

const QUICK_SEARCHES = [
  { label: 'Everline Foods Pvt Ltd', hint: 'Former name' },
  { label: 'Chandka Textils', hint: 'Typo' },
  { label: 'U91543WB1991PTC100411', hint: 'CIN' },
];

export default function App() {
  const {
    query,
    setQuery,
    debouncedQuery,
    clearQuery,
    stateFilter,
    setStateFilter,
    statusFilter,
    setStatusFilter,
    sort,
    setSort,
    resetFilters,
    resetAll,
    hasActiveFilters,
    filterOptions,
    paginatedResults,
    totalMatches,
    totalCompanies,
    loadError,
    isSearching,
    page,
    pageSize,
    totalPages,
    setPage,
  } = useCompanySearch();

  function handleSelectExample(exampleQuery) {
    resetFilters();
    setQuery(exampleQuery);
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <path
                  d="M6 3.5h8.5L19 8v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15.5a1 1 0 0 1 1-1Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d="m8.75 13.25 2.25 2.25 4.5-4.75"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="brand-text">
              <span className="brand-name">FileSure</span>
              <span className="brand-divider" aria-hidden="true" />
              <span className="brand-subtitle">Company Search</span>
            </div>
          </div>

          <span className="header-stat tabular-nums">
            <span className="header-stat-dot" aria-hidden="true" />
            {totalCompanies} companies indexed
          </span>
        </div>
      </header>

      <main className="container main-content">
        <section className="search-hero" aria-label="Search corporate registry">
          <div className="hero-header">
            <span className="hero-eyebrow">Corporate Registry Lookup</span>
            <h1 className="hero-title">Search Indian companies</h1>
            <p className="hero-subtitle">
              Verify entities across current names, former names, and CINs with typo-tolerant matching.
            </p>
          </div>

          <SearchBar
            value={query}
            onChange={setQuery}
            onClear={clearQuery}
            isSearching={isSearching}
          />

          {!query && (
            <div className="quick-search-row" aria-label="Quick search examples">
              <span className="quick-search-label">Try:</span>
              {QUICK_SEARCHES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSelectExample(item.label)}
                  className="quick-search-chip"
                >
                  <span className="quick-chip-hint">{item.hint}</span>{' '}
                  <span className="quick-chip-value">{item.label}</span>
                </button>
              ))}
            </div>
          )}

          <FilterBar
            states={filterOptions.states}
            statuses={filterOptions.statuses}
            stateFilter={stateFilter}
            onStateChange={setStateFilter}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            sort={sort}
            onSortChange={setSort}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
          />
        </section>

        {loadError ? (
          <div className="error-banner" role="alert">
            <strong>Unable to load dataset:</strong> {loadError}
          </div>
        ) : (
          <CompanyList
            results={paginatedResults}
            totalMatches={totalMatches}
            totalCompanies={totalCompanies}
            query={debouncedQuery}
            hasActiveFilters={hasActiveFilters}
            isSearching={isSearching}
            page={page}
            pageSize={pageSize}
            totalPages={totalPages}
            onPageChange={setPage}
            onResetAll={resetAll}
            onSelectExample={handleSelectExample}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p>Client-side corporate lookup · Fuse.js &amp; PapaParse</p>
          <p className="footer-hint">
            Press <kbd>/</kbd> to search &middot; <kbd>Esc</kbd> to clear
          </p>
        </div>
      </footer>
    </div>
  );
}
