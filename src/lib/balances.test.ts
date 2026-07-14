import { describe, expect, it } from 'vitest';
import { computeNetBalances } from './balances';
import type { Transaction } from './types';

function makeTransaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't1',
    description: 'Dinner',
    amountCents: 10000,
    payerId: 'a',
    participantIds: ['a', 'b', 'c'],
    split: { type: 'equal' },
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('computeNetBalances', () => {
  it('is empty for no transactions', () => {
    expect(computeNetBalances([])).toEqual({});
  });

  it('credits the payer and debits the other participants for a single equal split', () => {
    const balances = computeNetBalances([
      makeTransaction({ amountCents: 9000, payerId: 'a', participantIds: ['a', 'b', 'c'] }),
    ]);
    expect(balances).toEqual({ a: 6000, b: -3000, c: -3000 });
  });

  it('nets multiple transactions across different payers', () => {
    const balances = computeNetBalances([
      makeTransaction({
        id: 't1',
        amountCents: 9000,
        payerId: 'a',
        participantIds: ['a', 'b', 'c'],
      }),
      makeTransaction({ id: 't2', amountCents: 3000, payerId: 'b', participantIds: ['a', 'b'] }),
    ]);
    // t1: a +6000, b -3000, c -3000
    // t2: b +1500, a -1500
    expect(balances).toEqual({ a: 4500, b: -1500, c: -3000 });
  });

  it('excludes a non-participant from any effect on their balance', () => {
    const balances = computeNetBalances([
      makeTransaction({ payerId: 'a', participantIds: ['a', 'b'] }),
    ]);
    expect(balances.c).toBeUndefined();
  });

  it('always sums to zero regardless of remainder distribution', () => {
    const balances = computeNetBalances([
      makeTransaction({ amountCents: 10001, payerId: 'a', participantIds: ['a', 'b', 'c'] }),
      makeTransaction({
        amountCents: 5000,
        payerId: 'b',
        participantIds: ['a', 'b', 'c'],
        split: { type: 'percent', values: { a: 33.33, b: 33.33, c: 33.34 } },
      }),
    ]);
    const total = Object.values(balances).reduce((sum, v) => sum + v, 0);
    expect(total).toBe(0);
  });
});
