import { describe, expect, it } from 'vitest';
import { formatPrice } from './format.js';

describe('formatPrice', () => {
  it('formats whole dollars', () => {
    expect(formatPrice(1200)).toBe('USD 12.00');
  });

  it('formats negative amounts', () => {
    expect(formatPrice(-250, 'EUR')).toBe('-EUR 2.50');
  });
});
