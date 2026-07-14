import { describe, expect, it } from 'vitest';
import { computePerspective, computeTransactionTotals } from './perspective';
import type { Transaction } from './types';

function makeTransaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't1',
    description: 'Dinner',
    amountCents: 9000,
    payerId: 'a',
    participantIds: ['a', 'b', 'c'],
    split: { type: 'equal' },
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('computePerspective', () => {
  it('shows youAreOwedCents when the current user paid', () => {
    const perspective = computePerspective(makeTransaction({}), 'a');
    expect(perspective).toEqual({ youOweCents: 0, youAreOwedCents: 6000 });
  });

  it('shows youOweCents when someone else paid', () => {
    const perspective = computePerspective(makeTransaction({}), 'b');
    expect(perspective).toEqual({ youOweCents: 3000, youAreOwedCents: 0 });
  });

  it('shows nothing for a non-participant', () => {
    const perspective = computePerspective(makeTransaction({ participantIds: ['a', 'b'] }), 'c');
    expect(perspective).toEqual({ youOweCents: 0, youAreOwedCents: 0 });
  });

  it('shows nothing when the payer is the sole participant', () => {
    const perspective = computePerspective(
      makeTransaction({ amountCents: 2000, participantIds: ['a'] }),
      'a'
    );
    expect(perspective).toEqual({ youOweCents: 0, youAreOwedCents: 0 });
  });
});

describe('computeTransactionTotals', () => {
  it('sums each column independently across transactions', () => {
    const transactions = [
      makeTransaction({
        id: 't1',
        amountCents: 9000,
        payerId: 'a',
        participantIds: ['a', 'b', 'c'],
      }),
      makeTransaction({ id: 't2', amountCents: 3000, payerId: 'b', participantIds: ['a', 'b'] }),
    ];
    // From a's perspective: owed 6000 from t1, owes 1500 from t2
    expect(computeTransactionTotals(transactions, 'a')).toEqual({
      youOweCents: 1500,
      youAreOwedCents: 6000,
    });
  });

  it('is zero for no transactions', () => {
    expect(computeTransactionTotals([], 'a')).toEqual({ youOweCents: 0, youAreOwedCents: 0 });
  });
});
