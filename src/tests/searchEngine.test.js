import { describe, expect, it } from 'vitest';
import { loadCompanies } from '../utils/parseCompanies.js';
import { createSearchEngine } from '../utils/searchEngine.js';

const { companies } = loadCompanies();
const engine = createSearchEngine(companies);

describe('searchEngine (real companies.csv)', () => {
  it('returns all 600 companies when browsing with an empty query', () => {
    const results = engine.search('');
    expect(results).toHaveLength(600);
    expect(results[0]).toMatchObject({
      score: null,
      matchType: 'browse',
      matchedField: null,
      matchedValue: null,
      matchLabel: null,
    });
  });

  it('exposes sorted unique filter options derived from the dataset', () => {
    const { states, statuses } = engine.getFilterOptions();
    expect(states).toHaveLength(10);
    expect(statuses).toEqual(['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation']);
  });

  it('supports exact CIN search (including lowercase and separators)', () => {
    const exact = engine.search('U91543WB1991PTC100411');
    expect(exact).toHaveLength(1);
    expect(exact[0]).toMatchObject({
      matchType: 'exact_cin',
      matchedField: 'company_number',
      matchedValue: 'U91543WB1991PTC100411',
      score: 100,
    });
    expect(exact[0].company.name).toBe('Quillon Agro India Private Limited');

    const normalized = engine.search('u91543-wb-1991ptc100411');
    expect(normalized).toHaveLength(1);
    expect(normalized[0].company.companyNumber).toBe('U91543WB1991PTC100411');
  });

  it('supports partial CIN searches by prefix, state/year slice, and serial suffix', () => {
    const byPrefix = engine.search('U91543WB');
    expect(byPrefix.some((r) => r.company.companyNumber === 'U91543WB1991PTC100411')).toBe(true);
    expect(byPrefix.every((r) => r.matchType === 'partial_cin')).toBe(true);

    const bySuffix = engine.search('100411');
    expect(bySuffix).toHaveLength(1);
    expect(bySuffix[0].company.companyNumber).toBe('U91543WB1991PTC100411');
    expect(bySuffix[0].matchedField).toBe('company_number');

    const byStateYear = engine.search('MH1991');
    expect(byStateYear.length).toBeGreaterThan(0);
    expect(
      byStateYear.every(
        (r) => r.company.state === 'Maharashtra' && r.company.incorporatedYear === 1991
      )
    ).toBe(true);
  });

  it('preserves all duplicate current company names and never merges them', () => {
    const expectedCount = companies.filter(
      (c) => c.name === 'Manthan Logistics Private Limited'
    ).length;
    expect(expectedCount).toBe(5);

    const results = engine.search('Manthan Logistics Private Limited');
    const exactMatches = results.filter((r) => r.company.name === 'Manthan Logistics Private Limited');
    expect(exactMatches).toHaveLength(5);

    const uniqueCins = new Set(exactMatches.map((r) => r.company.companyNumber));
    expect(uniqueCins.size).toBe(5);
    expect(exactMatches.every((r) => r.matchType === 'exact_name' && r.score === 100)).toBe(true);
  });

  it('matches old names with suffix differences and explains the match reason', () => {
    const results = engine.search('Everline Foods Pvt Ltd');
    const renamed = results.find((r) => r.company.companyNumber === 'U91543WB1991PTC100411');

    expect(renamed).toBeDefined();
    expect(renamed).toMatchObject({
      matchType: 'exact_old_name',
      matchedField: 'old_name',
      matchedValue: 'Everline Foods Pvt Ltd',
      matchLabel: 'Exact old name match',
      score: 95,
    });

    // Current-name exact matches rank above old-name exact matches
    const firstExactNameIdx = results.findIndex((r) => r.matchType === 'exact_name');
    const oldNameIdx = results.findIndex((r) => r.company.companyNumber === 'U91543WB1991PTC100411');
    if (firstExactNameIdx !== -1) {
      expect(firstExactNameIdx).toBeLessThan(oldNameIdx);
    }
  });

  it('supports spelling mistakes in both current names and old names via Fuse.js', () => {
    const currentTypo = engine.search('Chandka Textils');
    expect(currentTypo.length).toBeGreaterThan(0);
    expect(
      currentTypo.some((r) => r.company.name.includes('Chandika Textiles'))
    ).toBe(true);
    expect(
      currentTypo.some((r) => r.matchType === 'fuzzy_name' && r.matchedField === 'name')
    ).toBe(true);

    const oldTypo = engine.search('Harbourly Electrcals');
    const oldMatch = oldTypo.find((r) => r.company.companyNumber === 'U16488TG1997PTC100685');
    expect(oldMatch).toBeDefined();
    expect(oldMatch.matchedField).toBe('old_name');
    expect(oldMatch.matchedValue).toBe('Harbourly Electricals Private Limited');
  });

  it('ranks exact matches above fuzzy matches', () => {
    const results = engine.search('Quillon Agro');
    expect(results.length).toBeGreaterThan(1);
    expect(results[0].matchType).toBe('exact_name');
    expect(results[0].score).toBe(100);

    const fuzzyIdx = results.findIndex((r) => r.matchType === 'fuzzy_name');
    if (fuzzyIdx !== -1) {
      expect(results[0].score).toBeGreaterThan(results[fuzzyIdx].score);
    }
  });

  it('never produces old_name matches for records with empty old_name', () => {
    const queries = ['Everline', 'Foods', 'Harbourly', 'Aarohan', 'Chandika'];
    for (const q of queries) {
      const results = engine.search(q);
      for (const result of results) {
        if (result.matchedField === 'old_name') {
          expect(result.company.oldName).not.toBeNull();
          expect(result.company.oldName.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('applies state and status filters with and without a search query', () => {
    const browseFiltered = engine.search('', { state: 'Maharashtra', status: 'Active' });
    expect(browseFiltered.length).toBeGreaterThan(0);
    expect(
      browseFiltered.every(
        (r) => r.company.state === 'Maharashtra' && r.company.status === 'Active'
      )
    ).toBe(true);

    const searchFiltered = engine.search('Kaveriya', {
      state: 'Tamil Nadu',
      status: 'Strike Off',
    });
    expect(searchFiltered.length).toBeGreaterThan(0);
    expect(
      searchFiltered.every(
        (r) => r.company.state === 'Tamil Nadu' && r.company.status === 'Strike Off'
      )
    ).toBe(true);
  });

  it('supports incorporation-date sorting (newest and oldest first)', () => {
    const newest = engine.search('', { sort: 'incorporated_desc' });
    expect(newest[0].company.incorporatedTime).toBeGreaterThanOrEqual(
      newest[1].company.incorporatedTime
    );
    expect(newest[0].company.incorporated).toBe('2024-12-17');

    const oldest = engine.search('', { sort: 'incorporated_asc' });
    expect(oldest[0].company.incorporatedTime).toBeLessThanOrEqual(
      oldest[1].company.incorporatedTime
    );
    expect(oldest[0].company.incorporated).toBe('1985-01-05');

    const filteredNewest = engine.search('Bluepeak', { sort: 'incorporated_desc' });
    for (let i = 1; i < filteredNewest.length; i += 1) {
      expect(filteredNewest[i - 1].company.incorporatedTime).toBeGreaterThanOrEqual(
        filteredNewest[i].company.incorporatedTime
      );
    }
  });

  it('returns empty results for unrelated gibberish queries', () => {
    expect(engine.search('zzzzqqqqxxxx')).toHaveLength(0);
  });
});
