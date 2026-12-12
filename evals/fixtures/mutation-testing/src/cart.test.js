import { describe, expect, it } from 'vitest';
import { cartTotal } from './cart.js';

// Green, full line coverage, but weak: no test sits on the discount boundary.
describe('cartTotal', () => {
  it('rejects an empty cart', () => {
    expect(() => cartTotal([])).toThrow('cart is empty');
  });

  it('sums small orders without a discount', () => {
    expect(cartTotal([{ price: 10, qty: 2 }])).toBe(20);
  });

  it('discounts large orders', () => {
    expect(cartTotal([{ price: 200, qty: 1 }])).toBe(180);
  });
});
