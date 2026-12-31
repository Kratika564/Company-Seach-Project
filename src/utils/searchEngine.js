import Fuse from 'fuse.js';
import { normalizeCin, normalizeCoreName, normalizeName } from './normalize.js';

const FUSE_OPTIONS = {
  includeScore: true,
  ignoreLocation: true,
  minMatchCharLength: 2,
  threshold: 0.35,
  findAllMatches: true,
};

const MATCH_PRIORITY = {
  exact_cin: 9,
  partial_cin: 8,
  exact_name: 7,
  exact_old_name: 6,
  prefix_name: 5,
  partial_name: 4,
  prefix_old_name: 3,
  partial_old_name: 2,
  fuzzy_name: 1,
  fuzzy_old_name: 0,
};

const MATCH_LABELS = {
  exact_cin: 'Exact CIN match',
  partial_cin: 'Partial CIN match',
  exact_name: 'Exact name match',
  prefix_name: 'Name starts with query',
  partial_name: 'Name contains query',
  fuzzy_name: 'Fuzzy name match',
  exact_old_name: 'Exact old name match',
  prefix_old_name: 'Old name starts with query',
  partial_old_name: 'Old name contains query',
  fuzzy_old_name: 'Fuzzy old name match',
};

function looksLikeCinQuery(rawQuery) {
  const trimmed = rawQuery.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  const cinQuery = normalizeCin(trimmed);
  return cinQuery.length >= 3 && /\d/.test(cinQuery);
}

function makeResult(company, matchType, matchedField, matchedValue, score) {
  return {
    company,
    score,
    matchType,
    matchedField,
    matchedValue,
    matchLabel: MATCH_LABELS[matchType] || null,
  };
}

function recordCandidate(candidates, result) {
  const key = result.company.companyNumber;
  const existing = candidates.get(key);
  if (!existing) {
    candidates.set(key, result);
    return;
  }

  const nextPriority = MATCH_PRIORITY[result.matchType] ?? -1;
  const existingPriority = MATCH_PRIORITY[existing.matchType] ?? -1;

  if (
    nextPriority > existingPriority ||
    (nextPriority === existingPriority && result.score > existing.score)
  ) {
    candidates.set(key, result);
  }
}

function fuseScoreToPercent(fuseScore = 1) {
  return Math.min(84, Math.max(1, Math.round((1 - fuseScore) * 90)));
}

function applyFilters(results, state, status) {
  const stateFilter = typeof state === 'string' ? state.trim() : '';
  const statusFilter = typeof status === 'string' ? status.trim() : '';

  if (!stateFilter && !statusFilter) return results;

  return results.filter(({ company }) => {
    if (stateFilter && company.state !== stateFilter) return false;
    if (statusFilter && company.status !== statusFilter) return false;
    return true;
  });
}

function sortResults(results, sort, hasQuery) {
  const sorted = [...results];

  sorted.sort((a, b) => {
    if (sort === 'incorporated_desc') {
      return (
        b.company.incorporatedTime - a.company.incorporatedTime ||
        a.company.companyNumber.localeCompare(b.company.companyNumber)
      );
    }

    if (sort === 'incorporated_asc') {
      return (
        a.company.incorporatedTime - b.company.incorporatedTime ||
        a.company.companyNumber.localeCompare(b.company.companyNumber)
      );
    }

    // Default: relevance
    if (hasQuery) {
      const priorityDiff =
        (MATCH_PRIORITY[b.matchType] ?? -1) - (MATCH_PRIORITY[a.matchType] ?? -1);
      if (priorityDiff !== 0) return priorityDiff;

      const scoreDiff = (b.score ?? 0) - (a.score ?? 0);
      if (scoreDiff !== 0) return scoreDiff;

      const aActive = a.company.status === 'Active' ? 0 : 1;
      const bActive = b.company.status === 'Active' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
    }

    return a.company.companyNumber.localeCompare(b.company.companyNumber);
  });

  return sorted;
}

export function createSearchEngine(companies = []) {
  const companiesWithOldName = companies.filter(
    (company) => typeof company.oldName === 'string' && company.oldName.length > 0
  );

  const nameFuse = new Fuse(companies, {
    ...FUSE_OPTIONS,
    keys: [
      { name: 'nameCore', weight: 0.75 },
      { name: 'nameNorm', weight: 0.25 },
    ],
  });

  // Dedicated index guarantees empty old_name records can never produce old-name matches.
  const oldNameFuse = new Fuse(companiesWithOldName, {
    ...FUSE_OPTIONS,
    keys: [
      { name: 'oldNameCore', weight: 0.75 },
      { name: 'oldNameNorm', weight: 0.25 },
    ],
  });

  const states = [...new Set(companies.map((c) => c.state))].sort((a, b) => a.localeCompare(b));
  const statuses = [...new Set(companies.map((c) => c.status))].sort((a, b) => a.localeCompare(b));

  function search(rawQuery = '', { state = '', status = '', sort = 'relevance' } = {}) {
    const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';

    if (!query) {
      const browseResults = companies.map((company) => ({
        company,
        score: null,
        matchType: 'browse',
        matchedField: null,
        matchedValue: null,
        matchLabel: null,
      }));
      return sortResults(applyFilters(browseResults, state, status), sort, false);
    }

    const candidates = new Map();

    if (looksLikeCinQuery(query)) {
      const cinQuery = normalizeCin(query);
      for (const company of companies) {
        if (company.cinNorm === cinQuery) {
          recordCandidate(
            candidates,
            makeResult(company, 'exact_cin', 'company_number', company.companyNumber, 100)
          );
        } else if (company.cinNorm.startsWith(cinQuery)) {
          recordCandidate(
            candidates,
            makeResult(company, 'partial_cin', 'company_number', company.companyNumber, 94)
          );
        } else if (company.cinNorm.includes(cinQuery)) {
          recordCandidate(
            candidates,
            makeResult(company, 'partial_cin', 'company_number', company.companyNumber, 88)
          );
        }
      }

      const filtered = applyFilters([...candidates.values()], state, status);
      return sortResults(filtered, sort, true);
    }

    const normQuery = normalizeName(query);
    const coreQuery = normalizeCoreName(query);

    if (!normQuery) {
      return [];
    }

    // 1. Deterministic exact, prefix, and substring passes for current names.
    for (const company of companies) {
      if (company.nameNorm === normQuery || (coreQuery && company.nameCore === coreQuery)) {
        recordCandidate(
          candidates,
          makeResult(company, 'exact_name', 'name', company.name, 100)
        );
      } else if (
        coreQuery.length >= 2 &&
        (company.nameCore.startsWith(coreQuery) || company.nameNorm.startsWith(normQuery))
      ) {
        recordCandidate(
          candidates,
          makeResult(company, 'prefix_name', 'name', company.name, 91)
        );
      } else if (
        coreQuery.length >= 3 &&
        (company.nameCore.includes(coreQuery) || company.nameNorm.includes(normQuery))
      ) {
        recordCandidate(
          candidates,
          makeResult(company, 'partial_name', 'name', company.name, 86)
        );
      }
    }

    // 2. Deterministic exact, prefix, and substring passes for non-empty old names only.
    for (const company of companiesWithOldName) {
      if (
        company.oldNameNorm === normQuery ||
        (coreQuery && company.oldNameCore === coreQuery)
      ) {
        recordCandidate(
          candidates,
          makeResult(company, 'exact_old_name', 'old_name', company.oldName, 95)
        );
      } else if (
        coreQuery.length >= 2 &&
        (company.oldNameCore.startsWith(coreQuery) || company.oldNameNorm.startsWith(normQuery))
      ) {
        recordCandidate(
          candidates,
          makeResult(company, 'prefix_old_name', 'old_name', company.oldName, 87)
        );
      } else if (
        coreQuery.length >= 3 &&
        (company.oldNameCore.includes(coreQuery) || company.oldNameNorm.includes(normQuery))
      ) {
        recordCandidate(
          candidates,
          makeResult(company, 'partial_old_name', 'old_name', company.oldName, 82)
        );
      }
    }

    // 3. Fuse.js fuzzy matching over core/normalized query.
    const fuzzyQuery = coreQuery || normQuery;

    for (const hit of nameFuse.search(fuzzyQuery)) {
      recordCandidate(
        candidates,
        makeResult(
          hit.item,
          'fuzzy_name',
          'name',
          hit.item.name,
          fuseScoreToPercent(hit.score)
        )
      );
    }

    for (const hit of oldNameFuse.search(fuzzyQuery)) {
      recordCandidate(
        candidates,
        makeResult(
          hit.item,
          'fuzzy_old_name',
          'old_name',
          hit.item.oldName,
          fuseScoreToPercent(hit.score)
        )
      );
    }

    const filtered = applyFilters([...candidates.values()], state, status);
    return sortResults(filtered, sort, true);
  }

  return {
    search,
    getFilterOptions: () => ({ states, statuses }),
  };
}
