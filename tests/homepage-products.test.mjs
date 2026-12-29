import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homepageProducts } from '../lib/catalogue/homepage-products.ts';

const gas = { id: 'gas', type: 'GAS', isActive: true, pricePerUnit: 1400 };
const cylinder = { id: 'cylinder', type: 'CYLINDER', isActive: true };
const accessory = { id: 'regulator', type: 'OTHER', isActive: true };

test('the featured refill is absent from all ordinary product shelves', () => {
  const result = homepageProducts([cylinder, gas, accessory]);
  assert.equal(result.cookingGas, gas);
  assert.deepEqual(result.otherProducts, [cylinder, accessory]);
});
test('a branch without gas still exposes its other active products', () => {
  assert.deepEqual(homepageProducts([cylinder]), { cookingGas: null, otherProducts: [cylinder] });
});
test('inactive gas is not promoted and inactive products are not offered', () => {
  assert.deepEqual(homepageProducts([{ ...gas, isActive: false }, cylinder, { ...accessory, isActive: false }]), { cookingGas: null, otherProducts: [cylinder] });
});
test('stock and price stay attached to the actual featured branch product', () => {
  const unavailable = { ...gas, availability: 'OUT_OF_STOCK', availableQuantity: 0, pricePerUnit: 1550 };
  assert.equal(homepageProducts([unavailable, cylinder]).cookingGas, unavailable);
});
