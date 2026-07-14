import { describe, expect, it } from 'vitest';
import { formatPayerLabel, formatSplitDetail, splitModeLabel } from './transactionSummary';
import type { Transaction } from './types';

describe('splitModeLabel', () => {
  it('maps each split type to its summary-line word', () => {
    expect(splitModeLabel('equal')).toBe('equally');
    expect(splitModeLabel('exact')).toBe('exactly');
    expect(splitModeLabel('percent')).toBe('by percentage');
  });
});

function makeTransaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't1',
    description: 'Dinner',
    amountCents: 10000,
    payerId: 'a',
    participantIds: ['a', 'b'],
    split: { type: 'equal' },
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('formatSplitDetail', () => {
  it('formats an equal split as "$X.XX/person"', () => {
    expect(
      formatSplitDetail(makeTransaction({ amountCents: 10000, participantIds: ['a', 'b'] }))
    ).toBe('$50.00/person');
  });

  it('formats an exact split as dollar amounts joined by " - "', () => {
    const detail = formatSplitDetail(
      makeTransaction({
        amountCents: 10000,
        participantIds: ['a', 'b'],
        split: { type: 'exact', values: { a: 8000, b: 2000 } },
      })
    );
    expect(detail).toBe('$80.00 - $20.00');
  });

  it('formats a percent split as percentages joined by " + "', () => {
    const detail = formatSplitDetail(
      makeTransaction({
        amountCents: 10000,
        participantIds: ['a', 'b'],
        split: { type: 'percent', values: { a: 20, b: 80 } },
      })
    );
    expect(detail).toBe('20% + 80%');
  });
});

describe('formatPayerLabel', () => {
  it('says "you" when the payer is the current user', () => {
    expect(formatPayerLabel('a', 'a', 'Ada Lovelace')).toBe('you');
  });

  it("uses the payer's name otherwise", () => {
    expect(formatPayerLabel('b', 'a', 'Bob Smith')).toBe('Bob Smith');
  });
});
