import { computeShares } from './split';
import type { PersonId, Transaction } from './types';

export type TransactionPerspective = {
  youOweCents: number;
  youAreOwedCents: number;
};

// R8/R9: a transaction row is rendered from the current user's point of view —
// what they owe (someone else paid, they're a participant) or are owed
// (they paid, others are participants). Non-participants see neither.
export function computePerspective(
  transaction: Transaction,
  currentPersonId: PersonId
): TransactionPerspective {
  if (!transaction.participantIds.includes(currentPersonId)) {
    return { youOweCents: 0, youAreOwedCents: 0 };
  }

  const shares = computeShares(transaction);
  const myShareCents = shares[currentPersonId] ?? 0;

  if (transaction.payerId === currentPersonId) {
    return { youOweCents: 0, youAreOwedCents: transaction.amountCents - myShareCents };
  }
  return { youOweCents: myShareCents, youAreOwedCents: 0 };
}

/** Sums each column of the transactions table for the running "You owe $X" header totals. */
export function computeTransactionTotals(
  transactions: Transaction[],
  currentPersonId: PersonId
): TransactionPerspective {
  return transactions.reduce(
    (totals, transaction) => {
      const { youOweCents, youAreOwedCents } = computePerspective(transaction, currentPersonId);
      return {
        youOweCents: totals.youOweCents + youOweCents,
        youAreOwedCents: totals.youAreOwedCents + youAreOwedCents,
      };
    },
    { youOweCents: 0, youAreOwedCents: 0 }
  );
}
