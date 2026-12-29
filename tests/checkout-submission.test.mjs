import test from 'node:test';
import assert from 'node:assert/strict';
import { submitCheckoutWithRecovery } from '../lib/api/checkout-submission.ts';

test('a successful first checkout never invokes recovery', async () => {
  const checkout = { id: 'first' };
  assert.deepEqual(await submitCheckoutWithRecovery({ create: async () => checkout, recover: async () => { throw new Error('Unexpected recovery'); }, uncertain: () => true }), { state: 'ready', checkout });
});
test('a lost response resumes the original reservation without a second POST', async () => {
  let posts = 0;
  const checkout = { id: 'committed', status: 'PAID', orderId: 'order' };
  const result = await submitCheckoutWithRecovery({ create: async () => { posts++; throw new Error('Lost response'); }, recover: async () => checkout, uncertain: () => true });
  assert.deepEqual(result, { state: 'ready', checkout });
  assert.equal(posts, 1);
});
test('a rolled-back server failure permits an immediate retry after a canonical check', async () => {
  assert.deepEqual(await submitCheckoutWithRecovery({ create: async () => { throw new Error('Server failure'); }, recover: async () => null, uncertain: () => true }), { state: 'retry' });
});
test('an unreachable recovery service keeps the outcome unknown and never resubmits', async () => {
  let posts = 0;
  assert.deepEqual(await submitCheckoutWithRecovery({ create: async () => { posts++; throw new Error('Network'); }, recover: async () => { throw new Error('Network'); }, uncertain: () => true }), { state: 'unknown' });
  assert.equal(posts, 1);
});
test('validation and stock errors retain their actionable message without recovery', async () => {
  const error = new Error('Insufficient stock');
  await assert.rejects(submitCheckoutWithRecovery({ create: async () => { throw error; }, recover: async () => { assert.fail('Unexpected recovery'); }, uncertain: () => false }), e => e === error);
});
