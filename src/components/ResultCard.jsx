import { useState } from 'react';

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatCapital(amount) {
  return INR_FORMATTER.format(amount);
}

function formatCapitalShort(amount) {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return null;
}

function formatIncorporationDate(timestamp, fallback) {
  if (!Number.isFinite(timestamp)) return fallback;
  return DATE_FORMATTER.format(new Date(timestamp));
}

function getStatusVariant(status) {
  switch (status) {
    case 'Active':
      return 'status-active';
    case 'Amalgamated':
      return 'status-amalgamated';
    case 'Strike Off':
      return 'status-strike-off';
    case 'Under Liquidation':
      return 'status-liquidation';
    default:
      return 'status-neutral';
  }
}

function getMatchVariant(matchedField) {
  switch (matchedField) {
    case 'company_number':
      return 'match-cin';
    case 'old_name':
      return 'match-old-name';
    case 'name':
      return 'match-name';
    default:
      return '';
  }
}

function highlightMatch(text, query, variantClass) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  if (!text || trimmed.length < 2) return text;

  const index = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (index === -1) return text;

  return (
    <>
      {text.slice(0, index)}
      <mark className={`match-highlight ${variantClass}`}>
        {text.slice(index, index + trimmed.length)}
      </mark>
      {text.slice(index + trimmed.length)}
    </>
  );
}

function formatEntityLabel(entityType) {
  if (entityType === 'Private') return 'Private Limited';
  if (entityType === 'Public') return 'Public Limited';
  return '—';
}

export default function ResultCard({ result, query = '' }) {
  const { company, matchedField, matchLabel, score } = result;
  const [copied, setCopied] = useState(false);

  const shortCapital = formatCapitalShort(company.paidUpCapitalInr);
  const cinQuery = matchedField === 'company_number' ? query.replace(/[^a-zA-Z0-9]/g, '') : '';

  async function handleCopyCin() {
    try {
      await navigator.clipboard.writeText(company.companyNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts; fail silently.
    }
  }

  return (
    <article className={`result-card ${matchedField === 'old_name' ? 'is-old-name-match' : ''}`}>
      <div className="result-card-header">
        <div className="result-title-group">
          <h2 className="company-name">
            {matchedField === 'name'
              ? highlightMatch(company.name, query, 'highlight-name')
              : company.name}
          </h2>

          <div className="cin-row">
            <span className="cin-label">CIN</span>
            <code className="cin-value">
              {matchedField === 'company_number'
                ? highlightMatch(company.companyNumber, cinQuery, 'highlight-cin')
                : company.companyNumber}
            </code>
            <button
              type="button"
              onClick={handleCopyCin}
              className={`copy-cin-button ${copied ? 'is-copied' : ''}`}
              aria-label={`Copy CIN ${company.companyNumber}`}
              title="Copy CIN"
            >
              {copied ? (
                <>
                  <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
                    <path
                      d="m3.5 8.5 3 3 6-6.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Copied
                </>
              ) : (
                <>
                  <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
                    <rect
                      x="5.5"
                      y="5.5"
                      width="8"
                      height="8"
                      rx="1.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="result-badges">
          <span className={`status-badge ${getStatusVariant(company.status)}`}>
            <span className="status-dot" aria-hidden="true" />
            {company.status}
          </span>
        </div>
      </div>

      {(matchLabel || company.oldName) && (
        <div className="result-context-row">
          {matchLabel && (
            <span className={`match-badge ${getMatchVariant(matchedField)}`}>
              {matchLabel}
              {typeof score === 'number' && (
                <span className="match-score tabular-nums">{score}%</span>
              )}
            </span>
          )}

          {company.oldName && (
            <p className={`old-name-note ${matchedField === 'old_name' ? 'is-matched' : ''}`}>
              <span className="old-name-label">Formerly:</span>{' '}
              {matchedField === 'old_name'
                ? highlightMatch(company.oldName, query, 'highlight-old-name')
                : company.oldName}
            </p>
          )}
        </div>
      )}

      <dl className="result-meta">
        <div className="meta-item">
          <dt>State</dt>
          <dd>{company.state}</dd>
        </div>
        <div className="meta-item">
          <dt>Incorporated</dt>
          <dd className="tabular-nums">
            {formatIncorporationDate(company.incorporatedTime, company.incorporated)}
          </dd>
        </div>
        <div className="meta-item">
          <dt>Paid-up Capital</dt>
          <dd className="tabular-nums capital-cell">
            <span>{formatCapital(company.paidUpCapitalInr)}</span>
            {shortCapital && <span className="capital-short">{shortCapital}</span>}
          </dd>
        </div>
        <div className="meta-item">
          <dt>Entity Type</dt>
          <dd>{formatEntityLabel(company.entityType)}</dd>
        </div>
      </dl>
    </article>
  );
}
