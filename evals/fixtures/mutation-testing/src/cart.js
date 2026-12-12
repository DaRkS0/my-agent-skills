export function cartTotal(items, discountLimit = 100) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('cart is empty');
  }
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  // Orders at or above the limit get 10% off.
  return total >= discountLimit ? total * 0.9 : total;
}
