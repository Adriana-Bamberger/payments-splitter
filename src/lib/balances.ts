import { computeShares } from './split';
import type { PersonId, Transaction } from './types';

// R25: net balance per person = amounts paid on behalf of others − own shares of
// others' payments. Implemented by crediting the full amount to the payer and
// debiting every participant (including the payer) their own share — the two
// are equivalent and this stays zero-sum by construction.
export function computeNetBalances(transactions: Transaction[]): Record<PersonId, number> {
  const balances: Record<PersonId, number> = {};
  const add = (id: PersonId, amountCents: number) => {
    balances[id] = (balances[id] ?? 0) + amountCents;
  };

  for (const transaction of transactions) {
    const shares = computeShares(transaction);
    add(transaction.payerId, transaction.amountCents);
    for (const participantId of transaction.participantIds) {
      add(participantId, -shares[participantId]);
    }
  }

  return balances;
}
