import type { PersonId } from './types';

export type SimplifiedPayment = {
  fromId: PersonId;
  toId: PersonId;
  amountCents: number;
};

// R26: greedy min-cash-flow — repeatedly match the largest debtor with the
// largest creditor, settle min(|debit|, credit), repeat until balanced.
// Guarantees at most n−1 payments since every step zeroes out at least one
// balance. Relies on netBalancesCents already summing to zero.
export function simplifyDebts(netBalancesCents: Record<PersonId, number>): SimplifiedPayment[] {
  const balances = Object.entries(netBalancesCents)
    .filter(([, amountCents]) => amountCents !== 0)
    .map(([personId, amountCents]) => ({ personId, amountCents }));

  const payments: SimplifiedPayment[] = [];

  while (balances.length > 0) {
    let debtorIndex = 0;
    let creditorIndex = 0;
    for (let i = 1; i < balances.length; i++) {
      if (balances[i].amountCents < balances[debtorIndex].amountCents) debtorIndex = i;
      if (balances[i].amountCents > balances[creditorIndex].amountCents) creditorIndex = i;
    }

    const debtor = balances[debtorIndex];
    const creditor = balances[creditorIndex];
    const amountCents = Math.min(-debtor.amountCents, creditor.amountCents);

    payments.push({ fromId: debtor.personId, toId: creditor.personId, amountCents });

    debtor.amountCents += amountCents;
    creditor.amountCents -= amountCents;

    for (let i = balances.length - 1; i >= 0; i--) {
      if (balances[i].amountCents === 0) balances.splice(i, 1);
    }
  }

  return payments;
}
