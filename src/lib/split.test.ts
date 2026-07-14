import { describe, expect, it } from 'vitest';
import { computeShares, exactSplitRemainderCents, percentRemainder, splitEqually } from './split';
import type { Transaction } from './types';

describe('splitEqually', () => {
  it('divides evenly when it divides cleanly', () => {
    expect(splitEqually(9000, ['a', 'b', 'c'])).toEqual({ a: 3000, b: 3000, c: 3000 });
  });

  it('gives the remainder cents to the first participants in order', () => {
    // 100 / 3 = 33.33.. -> 33, 33, 34 cents, with the leftover 1 cent going to "a"
    expect(splitEqually(100, ['a', 'b', 'c'])).toEqual({ a: 34, b: 33, c: 33 });
  });

  it('sums to exactly the original amount', () => {
    const shares = splitEqually(10001, ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    expect(Object.values(shares).reduce((sum, v) => sum + v, 0)).toBe(10001);
  });
});

describe('exactSplitRemainderCents', () => {
  it('is zero when values sum to the amount', () => {
    expect(exactSplitRemainderCents(10000, { a: 8000, b: 2000 })).toBe(0);
  });

  it('is positive when values undershoot', () => {
    expect(exactSplitRemainderCents(10000, { a: 4000, b: 4000 })).toBe(2000);
  });

  it('is negative when values overshoot', () => {
    expect(exactSplitRemainderCents(10000, { a: 6000, b: 6000 })).toBe(-2000);
  });
});

describe('percentRemainder', () => {
  it('is zero when percentages sum to 100', () => {
    expect(percentRemainder({ a: 20, b: 80 })).toBe(0);
  });

  it('is positive when under 100', () => {
    expect(percentRemainder({ a: 20, b: 30 })).toBe(50);
  });
});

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

describe('computeShares', () => {
  it('resolves an equal split', () => {
    const shares = computeShares(makeTransaction({ amountCents: 9000, split: { type: 'equal' } }));
    expect(shares).toEqual({ a: 3000, b: 3000, c: 3000 });
  });

  it('resolves an exact split by returning the stored values as-is', () => {
    const values = { a: 5000, b: 3000, c: 2000 };
    const shares = computeShares(makeTransaction({ split: { type: 'exact', values } }));
    expect(shares).toEqual(values);
  });

  it('resolves a percent split into cents summing to the full amount', () => {
    const shares = computeShares(
      makeTransaction({
        amountCents: 10000,
        split: { type: 'percent', values: { a: 33, b: 33, c: 34 } },
      })
    );
    expect(Object.values(shares).reduce((sum, v) => sum + v, 0)).toBe(10000);
    expect(shares.c).toBe(3400);
  });

  it('distributes percent-split remainder cents deterministically', () => {
    // 3-way 33.33% split of $1.00 -> 33, 33, 33 cents floored, 1 cent left over goes to "a"
    const shares = computeShares(
      makeTransaction({
        amountCents: 100,
        participantIds: ['a', 'b', 'c'],
        split: { type: 'percent', values: { a: 33.33, b: 33.33, c: 33.33 } },
      })
    );
    expect(shares).toEqual({ a: 34, b: 33, c: 33 });
  });
});
