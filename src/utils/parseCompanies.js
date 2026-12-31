import Papa from 'papaparse';
import companiesCsv from '../../data/companies.csv?raw';
import {
  getEntityTypeFromCin,
  isValidCin,
  normalizeCin,
  normalizeCoreName,
  normalizeName,
} from './normalize.js';

export const REQUIRED_FIELDS = [
  'company_number',
  'name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseCapital(value) {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

export function parseCompaniesCsv(csvText) {
  if (typeof csvText !== 'string' || !csvText.trim()) {
    return {
      companies: [],
      issues: [{ row: 0, companyNumber: null, type: 'empty_input', message: 'CSV input is empty.' }],
      stats: {
        totalRows: 0,
        validCount: 0,
        skippedCount: 0,
        duplicateCinCount: 0,
        malformedCinCount: 0,
        issueCount: 1,
      },
    };
  }

  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  const issues = [];
  const companies = [];
  const seenCins = new Set();

  let duplicateCinCount = 0;
  let malformedCinCount = 0;

  for (const error of parsed.errors) {
    issues.push({
      row: typeof error.row === 'number' ? error.row + 2 : 0,
      companyNumber: null,
      type: 'parse_error',
      message: error.message,
    });
  }

  parsed.data.forEach((rawRow, index) => {
    const rowNumber = index + 2; // 1-indexed header is row 1
    const cleanRow = {};
    for (const [key, value] of Object.entries(rawRow)) {
      cleanRow[key] = typeof value === 'string' ? value.trim() : '';
    }

    const missingFields = REQUIRED_FIELDS.filter((field) => !cleanRow[field]);
    if (missingFields.length > 0) {
      issues.push({
        row: rowNumber,
        companyNumber: cleanRow.company_number || null,
        type: 'missing_field',
        message: `Missing required field(s): ${missingFields.join(', ')}`,
      });
      return;
    }

    const companyNumber = cleanRow.company_number.toUpperCase();
    if (!isValidCin(companyNumber)) {
      malformedCinCount += 1;
      issues.push({
        row: rowNumber,
        companyNumber,
        type: 'malformed_cin',
        message: `Malformed company number: "${cleanRow.company_number}"`,
      });
      return;
    }

    const cinNorm = normalizeCin(companyNumber);
    if (seenCins.has(cinNorm)) {
      duplicateCinCount += 1;
      issues.push({
        row: rowNumber,
        companyNumber,
        type: 'duplicate_cin',
        message: `Duplicate company number: "${companyNumber}"`,
      });
      return;
    }

    if (!isValidIsoDate(cleanRow.incorporated)) {
      issues.push({
        row: rowNumber,
        companyNumber,
        type: 'invalid_date',
        message: `Invalid incorporation date: "${cleanRow.incorporated}"`,
      });
      return;
    }

    const paidUpCapitalInr = parseCapital(cleanRow.paid_up_capital_inr);
    if (paidUpCapitalInr === null) {
      issues.push({
        row: rowNumber,
        companyNumber,
        type: 'invalid_capital',
        message: `Invalid paid-up capital: "${cleanRow.paid_up_capital_inr}"`,
      });
      return;
    }

    seenCins.add(cinNorm);

    const name = cleanRow.name.replace(/\s+/g, ' ');
    const oldName = cleanRow.old_name ? cleanRow.old_name.replace(/\s+/g, ' ') : null;

    companies.push({
      companyNumber,
      cinNorm,
      name,
      nameNorm: normalizeName(name),
      nameCore: normalizeCoreName(name),
      oldName,
      oldNameNorm: oldName ? normalizeName(oldName) : '',
      oldNameCore: oldName ? normalizeCoreName(oldName) : '',
      state: cleanRow.state,
      incorporated: cleanRow.incorporated,
      incorporatedTime: Date.parse(`${cleanRow.incorporated}T00:00:00Z`),
      incorporatedYear: Number(cleanRow.incorporated.slice(0, 4)),
      status: cleanRow.status,
      entityType: getEntityTypeFromCin(companyNumber),
      paidUpCapitalInr,
    });
  });

  return {
    companies,
    issues,
    stats: {
      totalRows: parsed.data.length,
      validCount: companies.length,
      skippedCount: parsed.data.length - companies.length,
      duplicateCinCount,
      malformedCinCount,
      issueCount: issues.length,
    },
  };
}

export function loadCompanies() {
  return parseCompaniesCsv(companiesCsv);
}
