export default function FilterBar({
  states,
  statuses,
  stateFilter,
  onStateChange,
  statusFilter,
  onStatusChange,
  sort,
  onSortChange,
  hasActiveFilters,
  onResetFilters,
}) {
  const activeCount =
    (stateFilter ? 1 : 0) + (statusFilter ? 1 : 0) + (sort !== 'relevance' ? 1 : 0);

  return (
    <div className="filter-bar" aria-label="Search filters">
      <div className="filter-controls">
        <div className="filter-group">
          <label htmlFor="filter-state" className="filter-label">
            State
          </label>
          <div className="select-wrapper">
            <select
              id="filter-state"
              value={stateFilter}
              onChange={(event) => onStateChange(event.target.value)}
              className={`filter-select ${stateFilter ? 'has-value' : ''}`}
            >
              <option value="">All states</option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            <span className="select-chevron" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none">
                <path
                  d="m4 6 4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-status" className="filter-label">
            Status
          </label>
          <div className="select-wrapper">
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(event) => onStatusChange(event.target.value)}
              className={`filter-select ${statusFilter ? 'has-value' : ''}`}
            >
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <span className="select-chevron" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none">
                <path
                  d="m4 6 4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-sort" className="filter-label">
            Sort by
          </label>
          <div className="select-wrapper">
            <select
              id="filter-sort"
              value={sort}
              onChange={(event) => onSortChange(event.target.value)}
              className={`filter-select ${sort !== 'relevance' ? 'has-value' : ''}`}
            >
              <option value="relevance">Relevance</option>
              <option value="incorporated_desc">Newest incorporated</option>
              <option value="incorporated_asc">Oldest incorporated</option>
            </select>
            <span className="select-chevron" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none">
                <path
                  d="m4 6 4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>
      </div>

      {hasActiveFilters && (
        <button type="button" onClick={onResetFilters} className="reset-filters-button">
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
            <path
              d="M2.5 8a5.5 5.5 0 1 0 1.61-3.89L2.5 5.72M2.5 2.5v3.22h3.22"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Reset filters
          <span className="active-filter-count tabular-nums">{activeCount}</span>
        </button>
      )}
    </div>
  );
}
