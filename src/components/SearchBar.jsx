import { useEffect, useRef } from 'react';

function isTypingTarget(element) {
  if (!element) return false;
  const tagName = element.tagName;
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    element.isContentEditable
  );
}

export default function SearchBar({ value, onChange, onClear, isSearching }) {
  const inputRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (!isTypingTarget(document.activeElement)) {
          event.preventDefault();
          inputRef.current?.focus();
        }
      } else if (event.key === 'Escape' && document.activeElement === inputRef.current) {
        if (value) {
          onClear();
        } else {
          inputRef.current?.blur();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [value, onClear]);

  function handleClear() {
    onClear();
    inputRef.current?.focus();
  }

  return (
    <div className={`search-bar ${isSearching ? 'is-searching' : ''}`} role="search">
      <label htmlFor="company-search-input" className="sr-only">
        Search companies by name, old name, or CIN
      </label>

      <span className="search-icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="20" height="20" fill="none">
          <path
            d="M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm9 2.5-4.35-4.35"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <input
        ref={inputRef}
        id="company-search-input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by company name, former name, or CIN..."
        autoComplete="off"
        spellCheck="false"
        className="search-input"
      />

      <div className="search-actions">
        {isSearching && (
          <span className="search-spinner" role="status" aria-label="Searching" />
        )}

        {value ? (
          <button
            type="button"
            onClick={handleClear}
            className="clear-button"
            aria-label="Clear search"
            title="Clear search (Esc)"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : (
          <kbd className="shortcut-hint" title="Press / to search">
            /
          </kbd>
        )}
      </div>
    </div>
  );
}
