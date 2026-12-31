import { describe, expect, it } from 'vitest';
import {
  getEntityTypeFromCin,
  isValidCin,
  normalizeCin,
  normalizeCoreName,
  normalizeName,
} from '../utils/normalize.js';

describe('normalize utilities', () => {
  it('normalizes CIN strings by stripping separators and uppercasing', () => {
    expect(normalizeCin(' u91543-wb-1991 ptc 100411 ')).toBe('U91543WB1991PTC100411');
    expect(normalizeCin(null)).toBe('');
  });

  it('validates CIN format strictly without stripping invalid punctuation', () => {
    expect(isValidCin('U91543WB1991PTC100411')).toBe(true);
    expect(isValidCin('u79601gj1996plc163431')).toBe(true);
    expect(isValidCin('U91543-WB-1991PTC100411')).toBe(false);
    expect(isValidCin('INVALID123')).toBe(false);
    expect(isValidCin('')).toBe(false);
  });

  it('derives entity type from valid CINs', () => {
    expect(getEntityTypeFromCin('U91543WB1991PTC100411')).toBe('Private');
    expect(getEntityTypeFromCin('U79601GJ1996PLC163431')).toBe('Public');
    expect(getEntityTypeFromCin('BAD-CIN')).toBeNull();
  });

  it('normalizes names and expands legal abbreviations', () => {
    expect(normalizeName('Everline Foods Pvt Ltd')).toBe('everline foods private limited');
    expect(normalizeName('Lotusfield Chemicals (India) Limited')).toBe(
      'lotusfield chemicals india limited'
    );
    expect(normalizeName('  Quillon   Agro  Pvt. Ltd. ')).toBe('quillon agro private limited');
  });

  it('computes core names by removing legal suffixes and India filler token', () => {
    expect(normalizeCoreName('Everline Foods Pvt Ltd')).toBe('everline foods');
    expect(normalizeCoreName('Everline Foods India Private Limited')).toBe('everline foods');
    expect(normalizeCoreName('Lotusfield Chemicals (India) Limited')).toBe('lotusfield chemicals');
    expect(normalizeCoreName('India Pvt Ltd')).toBe('india private limited');
  });
});
