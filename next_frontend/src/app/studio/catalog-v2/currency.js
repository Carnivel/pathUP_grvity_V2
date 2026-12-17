const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
  AED: 'AED',
  JPY: '¥',
};

const KNOWN_SYMBOL_CHARS = new Set(['₹', '$', '€', '£', '¥', '₩', '฿', '₫', '₴', '₦', '₱', '₪', '₡', '₲', '₵', '₸', '₺', '₼', '₽']);

export function normalizeCurrencyCode(currency = 'INR') {
  const code = String(currency || 'INR').trim().toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : 'INR';
}

export function getCurrencySymbol(currency = 'INR') {
  const code = normalizeCurrencyCode(currency);
  return CURRENCY_SYMBOLS[code] || code;
}

export function getLocaleForCurrency(currency = 'INR') {
  const code = normalizeCurrencyCode(currency);
  return code === 'INR' ? 'en-IN' : 'en-US';
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parse a canonical decimal string (e.g. "45000", "125000.50", "0.00")
 * into BigInt minor units (paise/cents) without floating-point arithmetic.
 */
export function decimalToMinorUnits(value) {
  if (value == null) return null;
  if (typeof value === 'boolean') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return null;
    const str = String(value);
    if (/[eE]/.test(str)) return null;
    return decimalToMinorUnits(str);
  }
  const str = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) return null;
  const [whole, frac = ''] = str.split('.');
  const cleanWhole = whole.replace(/^0+(?=\d)/, '') || '0';
  return BigInt(cleanWhole) * 100n + BigInt(frac.padEnd(2, '0'));
}

export function minorUnitsToDecimalString(minorUnits, { trimWholeZeros = false } = {}) {
  if (typeof minorUnits !== 'bigint') return '';
  const negative = minorUnits < 0n;
  const abs = negative ? -minorUnits : minorUnits;
  const whole = abs / 100n;
  const cents = abs % 100n;
  const prefix = negative ? '-' : '';
  if (trimWholeZeros && cents === 0n) {
    return `${prefix}${whole.toString()}`;
  }
  return `${prefix}${whole.toString()}.${cents.toString().padStart(2, '0')}`;
}

export function minorUnitsToNumber(minorUnits) {
  if (typeof minorUnits !== 'bigint') return null;
  return Number(minorUnitsToDecimalString(minorUnits));
}

export function sumMinorUnits(items) {
  let total = 0n;
  for (const val of items) {
    if (typeof val === 'bigint') total += val;
  }
  return total;
}

export function multiplyMinorUnits(minorUnits, count) {
  if (typeof minorUnits !== 'bigint') return null;
  const n = Number(count);
  if (!Number.isInteger(n) || n < 0) return null;
  return minorUnits * BigInt(n);
}

/**
 * Strictly validate and parse human-entered or pasted currency values.
 * Does not silently reinterpret malformed comma grouping, extra decimals,
 * negative numbers, alphabetic text, or mismatched currency symbols.
 */
export function parseCurrencyInput(raw, currency = 'INR', { allowZero = false, maxIntegerDigits = 14 } = {}) {
  const code = normalizeCurrencyCode(currency);
  const symbol = getCurrencySymbol(code);

  if (raw == null || raw === '') {
    return { valid: false, empty: true, canonical: '', minorUnits: null, error: null, reason: 'empty' };
  }
  if (typeof raw === 'boolean') {
    return { valid: false, empty: false, canonical: '', minorUnits: null, error: 'Enter a valid amount.', reason: 'type' };
  }

  let str = typeof raw === 'number'
    ? (Number.isFinite(raw) ? String(raw) : 'NaN')
    : String(raw);
  str = str.trim();

  if (!str) {
    return { valid: false, empty: true, canonical: '', minorUnits: null, error: null, reason: 'empty' };
  }

  // Reject negative signs anywhere before stripping symbol
  if (str.includes('-')) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: allowZero
        ? 'Negative amounts are not supported.'
        : 'Enter a positive amount with up to two decimal places (or choose Confirmed zero).',
      reason: 'negative',
    };
  }

  // Check and strip matching currency prefix (e.g. "₹", "₹ ", "INR ", "$", "USD ")
  const symbolVariants = [symbol];
  if (code === 'USD' && symbol !== '$') symbolVariants.push('$');
  let body = str;
  const prefixPattern = new RegExp(`^(?:${[...symbolVariants, code].map(escapeRegExp).join('|')})\\s*`, 'i');
  const firstChar = str[0];

  if (prefixPattern.test(str)) {
    const matchedPrefix = str.match(prefixPattern)[0];
    const trimmedPrefix = matchedPrefix.trim();
    // If the user typed a 3-letter code prefix (e.g. "INR"), require exact code match (not "IN" or arbitrary word)
    if (/^[A-Za-z]+$/.test(trimmedPrefix) && trimmedPrefix.toUpperCase() !== code) {
      return {
        valid: false,
        empty: false,
        canonical: '',
        minorUnits: null,
        error: `Use ${symbol} or enter numbers for ${code}.`,
        reason: 'currency_symbol',
      };
    }
    body = str.slice(matchedPrefix.length).trim();
  } else if (KNOWN_SYMBOL_CHARS.has(firstChar)) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: `Unsupported currency symbol "${firstChar}" for ${code}. Use ${symbol} or enter digits only.`,
      reason: 'currency_symbol',
    };
  }

  if (!body) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: allowZero
        ? 'Enter a valid amount.'
        : 'Enter a positive amount with up to two decimal places (or choose Confirmed zero).',
      reason: 'empty_after_symbol',
    };
  }

  // Reject any remaining currency symbols anywhere in body
  for (const ch of body) {
    if (KNOWN_SYMBOL_CHARS.has(ch)) {
      return {
        valid: false,
        empty: false,
        canonical: '',
        minorUnits: null,
        error: `Invalid currency symbol "${ch}".`,
        reason: 'currency_symbol',
      };
    }
  }

  // Reject alphabetic characters (including scientific notation like 1e5, NaN, Infinity, words)
  if (/[A-Za-z]/.test(body)) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: 'Enter numbers only (for example, 45,000 or 1,25,000.50).',
      reason: 'alphabetic',
    };
  }

  // Reject whitespace inside the numeric body (e.g. "45 000") or unexpected punctuation
  if (!/^[0-9.,]+$/.test(body)) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: 'Enter a valid numeric amount without special characters.',
      reason: 'invalid_chars',
    };
  }

  const dotParts = body.split('.');
  if (dotParts.length > 2) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: 'Enter a single decimal point only.',
      reason: 'multiple_decimals',
    };
  }

  const [intPart, fracPart] = dotParts;
  if (fracPart !== undefined) {
    if (!intPart || !fracPart) {
      return {
        valid: false,
        empty: false,
        canonical: '',
        minorUnits: null,
        error: 'Enter digits before and after the decimal point (for example, 125000.50).',
        reason: 'incomplete_decimal',
      };
    }
    if (fracPart.includes(',')) {
      return {
        valid: false,
        empty: false,
        canonical: '',
        minorUnits: null,
        error: 'Commas are not allowed after the decimal point.',
        reason: 'comma_in_decimal',
      };
    }
    if (!/^\d{1,2}$/.test(fracPart)) {
      return {
        valid: false,
        empty: false,
        canonical: '',
        minorUnits: null,
        error: 'Enter up to two decimal places only.',
        reason: 'excess_precision',
      };
    }
  }

  if (intPart.includes(',')) {
    const validGrouping = code === 'INR'
      ? /^\d{1,2}(?:,\d{2})*,\d{3}$/.test(intPart)
      : /^\d{1,3}(?:,\d{3})+$/.test(intPart);
    if (!validGrouping) {
      return {
        valid: false,
        empty: false,
        canonical: '',
        minorUnits: null,
        error: code === 'INR'
          ? 'Check comma grouping (use Indian format such as 45,000 or 1,25,000, or enter digits without commas).'
          : 'Check comma grouping (use standard 3-digit grouping such as 125,000, or enter digits without commas).',
        reason: 'invalid_grouping',
      };
    }
  } else if (!/^\d+$/.test(intPart)) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: 'Enter a valid numeric amount.',
      reason: 'invalid_integer',
    };
  }

  const cleanInt = intPart.replace(/,/g, '').replace(/^0+(?=\d)/, '') || '0';
  if (cleanInt.length > maxIntegerDigits) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits: null,
      error: `Amount exceeds the maximum supported digits (${maxIntegerDigits} before decimal).`,
      reason: 'max_digits',
    };
  }

  const minorUnits = BigInt(cleanInt) * 100n + BigInt((fracPart || '').padEnd(2, '0'));
  if (!allowZero && minorUnits <= 0n) {
    return {
      valid: false,
      empty: false,
      canonical: '',
      minorUnits,
      error: 'Enter a positive amount with up to two decimal places (or choose Confirmed zero).',
      reason: 'non_positive',
    };
  }

  const canonical = fracPart !== undefined
    ? `${cleanInt}.${fracPart.padEnd(2, '0')}`
    : cleanInt;

  return {
    valid: true,
    empty: false,
    canonical,
    minorUnits,
    error: null,
    reason: null,
  };
}

export function formatCurrencyAmount(amount, currency = 'INR') {
  if (amount == null || amount === '' || typeof amount === 'boolean') return '—';

  const code = normalizeCurrencyCode(currency);
  const locale = getLocaleForCurrency(code);

  let decimalStr;
  let hasFractional = false;

  if (typeof amount === 'bigint') {
    hasFractional = (amount < 0n ? -amount : amount) % 100n !== 0n;
    decimalStr = minorUnitsToDecimalString(amount, { trimWholeZeros: !hasFractional });
  } else {
    const parsed = parseCurrencyInput(amount, code, { allowZero: true, maxIntegerDigits: 18 });
    let minor = null;
    if (parsed.valid) {
      minor = parsed.minorUnits;
    } else {
      minor = decimalToMinorUnits(amount);
    }
    if (minor === null) {
      const num = Number(amount);
      if (!Number.isFinite(num)) return '—';
      hasFractional = num % 1 !== 0;
      decimalStr = String(num);
    } else {
      hasFractional = (minor < 0n ? -minor : minor) % 100n !== 0n;
      decimalStr = minorUnitsToDecimalString(minor, { trimWholeZeros: !hasFractional });
    }
  }

  try {
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: hasFractional ? 2 : 0,
      maximumFractionDigits: hasFractional ? 2 : 0,
    });
    try {
      return formatter.format(decimalStr);
    } catch {
      return formatter.format(Number(decimalStr));
    }
  } catch {
    return `${code} ${decimalStr}`;
  }
}
