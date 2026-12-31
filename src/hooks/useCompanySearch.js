import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadCompanies } from '../utils/parseCompanies.js';
import { createSearchEngine } from '../utils/searchEngine.js';

const DEBOUNCE_MS = 180;
const DEFAULT_PAGE_SIZE = 20;

export function useCompanySearch({ pageSize = DEFAULT_PAGE_SIZE } = {}) {
  const dataset = useMemo(() => {
    try {
      const { companies, issues, stats } = loadCompanies();
      const engine = createSearchEngine(companies);
      return {
        engine,
        filterOptions: engine.getFilterOptions(),
        totalCompanies: companies.length,
        issues,
        stats,
        loadError: null,
      };
    } catch (error) {
      return {
        engine: createSearchEngine([]),
        filterOptions: { states: [], statuses: [] },
        totalCompanies: 0,
        issues: [],
        stats: null,
        loadError: error instanceof Error ? error.message : 'Failed to load company dataset.',
      };
    }
  }, []);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!query.trim()) {
      setDebouncedQuery('');
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query]);

  // Reset to page 1 whenever the active search parameters change.
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, stateFilter, statusFilter, sort]);

  const results = useMemo(
    () =>
      dataset.engine.search(debouncedQuery, {
        state: stateFilter,
        status: statusFilter,
        sort,
      }),
    [dataset.engine, debouncedQuery, stateFilter, statusFilter, sort]
  );

  const totalMatches = results.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedResults = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return results.slice(start, start + pageSize);
  }, [results, safePage, pageSize]);

  const isSearching = query.trim() !== debouncedQuery.trim();
  const hasActiveFilters = Boolean(stateFilter || statusFilter || sort !== 'relevance');

  const clearQuery = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setStateFilter('');
    setStatusFilter('');
    setSort('relevance');
    setPage(1);
  }, []);

  const resetAll = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setStateFilter('');
    setStatusFilter('');
    setSort('relevance');
    setPage(1);
  }, []);

  return {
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
    filterOptions: dataset.filterOptions,
    results,
    paginatedResults,
    totalMatches,
    totalCompanies: dataset.totalCompanies,
    dataIssues: dataset.issues,
    loadError: dataset.loadError,
    isSearching,
    page: safePage,
    pageSize,
    totalPages,
    setPage,
  };
}
