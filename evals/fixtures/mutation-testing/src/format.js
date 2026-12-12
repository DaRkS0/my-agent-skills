export function formatPrice(cents, currency = 'USD') {
  if (!Number.isInteger(cents)) {
    throw new TypeError('cents must be an integer');
  }
  if (cents < 0) {
    return `-${formatPrice(-cents, currency)}`;
  }
  return `${currency} ${(cents / 100).toFixed(2)}`;
}
