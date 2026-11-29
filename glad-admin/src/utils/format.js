// All money in the app is stored in CENTS (same as your backend). Format only when displaying.

export const formatPrice = (cents = 0) =>
  'R' +
  (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// "149.00" or "R149.00" -> 14900
export const randsToCents = (rands) => {
  const n = parseFloat(String(rands).replace(/[^\d.]/g, ''));
  return Number.isNaN(n) ? 0 : Math.round(n * 100);
};

// 14900 -> "149.00" (for form inputs)
export const centsToRands = (cents = 0) => (cents / 100).toFixed(2);

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const formatDateTime = (iso) => {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${formatDate(iso)} at ${time}`;
};

export const pluralise = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
