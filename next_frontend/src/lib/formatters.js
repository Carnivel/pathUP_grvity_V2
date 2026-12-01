/**
 * Shared formatting helpers for PathUp College UI components.
 */

export function formatSalaryValue(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return null;
    if (num < 500) {
        return `₹ ${num} LPA`;
    }
    if (num >= 100000) {
        return `₹ ${(num / 100000).toFixed(1)} LPA`;
    }
    return `₹ ${Math.round(num).toLocaleString('en-IN')}`;
}

export function formatFeeINR(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return null;
    return `₹ ${Math.round(num).toLocaleString('en-IN')}`;
}
