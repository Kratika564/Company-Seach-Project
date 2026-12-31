import { describe, expect, it } from 'vitest';
import { loadCompanies, parseCompaniesCsv } from '../utils/parseCompanies.js';

const HEADER = 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr';

describe('parseCompanies', () => {
  it('parses all 600 records cleanly from the real companies.csv', () => {
    const { companies, issues, stats } = loadCompanies();

    expect(stats.totalRows).toBe(600);
    expect(stats.validCount).toBe(600);
    expect(stats.skippedCount).toBe(0);
    expect(stats.duplicateCinCount).toBe(0);
    expect(stats.malformedCinCount).toBe(0);
    expect(issues).toHaveLength(0);
    expect(companies).toHaveLength(600);

    const withOldName = companies.filter((company) => company.oldName !== null);
    const withoutOldName = companies.filter((company) => company.oldName === null);
    expect(withOldName).toHaveLength(90);
    expect(withoutOldName).toHaveLength(510);

    const first = companies[0];
    expect(first).toMatchObject({
      companyNumber: 'U63241UP2023PTC100000',
      cinNorm: 'U63241UP2023PTC100000',
      name: 'Chandika Textiles Private Limited',
      nameCore: 'chandika textiles',
      oldName: null,
      oldNameNorm: '',
      oldNameCore: '',
      state: 'Uttar Pradesh',
      incorporated: '2023-07-22',
      incorporatedYear: 2023,
      status: 'Strike Off',
      entityType: 'Private',
      paidUpCapitalInr: 14200000,
    });

    const renamed = companies.find((c) => c.companyNumber === 'U91543WB1991PTC100411');
    expect(renamed).toMatchObject({
      name: 'Quillon Agro India Private Limited',
      nameCore: 'quillon agro',
      oldName: 'Everline Foods Pvt Ltd',
      oldNameNorm: 'everline foods private limited',
      oldNameCore: 'everline foods',
      entityType: 'Private',
    });

    const publicCo = companies.find((c) => c.companyNumber === 'U79601GJ1996PLC163431');
    expect(publicCo).toMatchObject({
      name: 'Lotusfield Chemicals (India) Limited',
      nameCore: 'lotusfield chemicals',
      entityType: 'Public',
    });
  });

  it('handles empty and whitespace-only old_name values', () => {
    const csv = [
      HEADER,
      'U63241UP2023PTC100000,Alpha Textiles Private Limited,   ,Uttar Pradesh,2023-07-22,Active,1000000',
      'U26441RJ1988PLC100137,Beta Infra Limited,,Rajasthan,1988-03-18,Active,2000000',
    ].join('\n');

    const { companies, issues } = parseCompaniesCsv(csv);
    expect(issues).toHaveLength(0);
    expect(companies).toHaveLength(2);
    expect(companies[0].oldName).toBeNull();
    expect(companies[0].oldNameCore).toBe('');
    expect(companies[1].oldName).toBeNull();
  });

  it('detects malformed and duplicate company numbers (case-insensitive)', () => {
    const csv = [
      HEADER,
      'U63241UP2023PTC100000,Alpha Textiles Private Limited,,Uttar Pradesh,2023-07-22,Active,1000000',
      'u63241up2023ptc100000,Duplicate Alpha Private Limited,,Delhi,2023-07-22,Active,1500000',
      'BAD-CIN-123,Malformed Co Limited,,Gujarat,2020-01-10,Active,500000',
    ].join('\n');

    const { companies, issues, stats } = parseCompaniesCsv(csv);
    expect(companies).toHaveLength(1);
    expect(companies[0].name).toBe('Alpha Textiles Private Limited');
    expect(stats.duplicateCinCount).toBe(1);
    expect(stats.malformedCinCount).toBe(1);
    expect(stats.skippedCount).toBe(2);
    expect(issues.map((issue) => issue.type)).toEqual(['duplicate_cin', 'malformed_cin']);
  });

  it('flags missing required fields, invalid dates, and invalid capital', () => {
    const csv = [
      HEADER,
      'U63241UP2023PTC100000,,,Uttar Pradesh,2023-07-22,Active,1000000',
      'U26441RJ1988PLC100137,Beta Infra Limited,,Rajasthan,2023-02-30,Active,2000000',
      'U63583TN2003PTC100274,Gamma Trading Private Limited,,Tamil Nadu,2003-11-25,Active,-500',
      'U91543WB1991PTC100411,Delta Foods Private Limited,,West Bengal,1991-10-04,Active,abc',
    ].join('\n');

    const { companies, issues, stats } = parseCompaniesCsv(csv);
    expect(companies).toHaveLength(0);
    expect(stats.skippedCount).toBe(4);
    expect(issues.map((issue) => issue.type)).toEqual([
      'missing_field',
      'invalid_date',
      'invalid_capital',
      'invalid_capital',
    ]);
  });

  it('returns an issue for empty CSV input', () => {
    const { companies, issues, stats } = parseCompaniesCsv('   ');
    expect(companies).toHaveLength(0);
    expect(stats.issueCount).toBe(1);
    expect(issues[0].type).toBe('empty_input');
  });
});
