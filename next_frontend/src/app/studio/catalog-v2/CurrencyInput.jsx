'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { formatCurrencyAmount, normalizeCurrencyCode, parseCurrencyInput } from './currency';
import { input as baseInputClass } from './shared';

/**
 * Accessible currency input suitable for Indian (en-IN) and international fee data.
 * - Preserves cursor position while typing (no aggressive mid-typing reformatting).
 * - Validates grouping, precision, symbols, and negative values strictly.
 * - Formats safely on blur using Intl.NumberFormat.
 * - Emits canonical decimal strings (e.g. "45000", "125000.50") when valid, or raw
 *   user text when invalid so validation errors are preserved and never coerced.
 */
export default function CurrencyInput({
  id,
  fieldKey,
  value = '',
  currency = 'INR',
  onChange,
  onBlur,
  error = null,
  errorId,
  hint = null,
  hintId,
  disabled = false,
  required = false,
  placeholder,
  className = '',
  ariaLabel,
  showPreview = true,
  allowZero = false,
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const previewId = `${inputId}-preview`;
  const code = normalizeCurrencyCode(currency);
  const inputRef = useRef(null);
  const [isFocused, setIsFocused] = useState(false);

  const formatExternal = (extVal) => {
    if (extVal == null || extVal === '') return '';
    const parsed = parseCurrencyInput(extVal, code, { allowZero: true });
    if (parsed.valid) {
      return formatCurrencyAmount(parsed.minorUnits, code);
    }
    return String(extVal);
  };

  const [draft, setDraft] = useState(() => formatExternal(value));
  const lastEmittedRef = useRef(undefined);

  // Sync display when external value or currency changes while unfocused (or reset externally)
  useEffect(() => {
    if (isFocused) return;
    setDraft(formatExternal(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, code, isFocused]);

  // Also sync if external value changed programmatically even while focused (e.g. status reset)
  useEffect(() => {
    if (!isFocused) return;
    if (lastEmittedRef.current !== undefined && lastEmittedRef.current !== value) {
      setDraft(formatExternal(value));
    }
    lastEmittedRef.current = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const parsedCurrent = parseCurrencyInput(isFocused ? draft : (value ?? ''), code, { allowZero });
  const hasPreview = showPreview && parsedCurrent.valid;
  const previewText = hasPreview ? formatCurrencyAmount(parsedCurrent.minorUnits, code) : '';

  const describedBy = [
    hasPreview ? previewId : undefined,
    hint && hintId ? hintId : undefined,
    error && errorId ? errorId : undefined,
  ].filter(Boolean).join(' ') || undefined;

  const handleFocus = () => {
    setIsFocused(true);
    lastEmittedRef.current = value;
  };

  const handleChange = (event) => {
    const raw = event.target.value;
    setDraft(raw);
    const parsed = parseCurrencyInput(raw, code, { allowZero });
    const emitted = raw.trim() === '' ? '' : (parsed.valid ? parsed.canonical : raw);
    lastEmittedRef.current = emitted;
    onChange?.(emitted);
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseCurrencyInput(draft, code, { allowZero });
    if (draft.trim() === '') {
      setDraft('');
    } else if (parsed.valid) {
      setDraft(formatCurrencyAmount(parsed.minorUnits, code));
    }
    onBlur?.();
  };

  const effectivePlaceholder = placeholder || (code === 'INR' ? 'e.g. 45,000' : 'e.g. 1,250.00');

  return (
    <div className="grid min-w-0 gap-1">
      <input
        ref={inputRef}
        id={inputId}
        data-field-key={fieldKey}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={ariaLabel}
        aria-required={required ? 'true' : undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        required={required}
        disabled={disabled}
        placeholder={effectivePlaceholder}
        className={`${baseInputClass} cms-tabular${error ? ' cms-input-error' : ''}${className ? ` ${className}` : ''}`}
        value={draft}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
      />
      {hasPreview && (
        <p id={previewId} className="text-[11px] font-normal text-[var(--cms-text-secondary)] cms-tabular">
          Formatted: {previewText}
        </p>
      )}
    </div>
  );
}
