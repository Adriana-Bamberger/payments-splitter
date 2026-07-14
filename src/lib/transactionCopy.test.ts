import { describe, expect, it } from 'vitest';
import { formatTransactionDetails } from './transactionCopy';

describe('formatTransactionDetails', () => {
  it('credits the payer by name when someone else paid', () => {
    expect(formatTransactionDetails('Dinner', 'Ada Lovelace', false)).toBe(
      'Dinner from Ada Lovelace'
    );
  });

  it('says "paid by you" when the current user is the payer', () => {
    expect(formatTransactionDetails('Dinner', 'Ada Lovelace', true)).toBe('Dinner — paid by you');
  });
});
