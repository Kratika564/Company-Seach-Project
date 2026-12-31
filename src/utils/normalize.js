export const CIN_REGEX = /^[LU]\d{5}[A-Z]{2}\d{4}(PTC|PLC)\d{6}$/;

const LEGAL_SUFFIX_AND_FILLER_REGEX = /\b(private|limited|india)\b/g;

export function normalizeCin(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function isValidCin(value) {
  if (typeof value !== 'string') return false;
  return CIN_REGEX.test(value.trim().toUpperCase());
}

export function getEntityTypeFromCin(cin) {
  if (typeof cin !== 'string') return null;
  const match = cin.trim().toUpperCase().match(CIN_REGEX);
  if (!match) return null;
  return match[1] === 'PTC' ? 'Private' : 'Public';
}

export function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value
    .toLowerCase()
    .replace(/[().,/-]+/g, ' ')
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCoreName(value) {
  const full = normalizeName(value);
  if (!full) return '';
  const core = full
    .replace(LEGAL_SUFFIX_AND_FILLER_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return core || full;
}
