import { formatCents } from './money';
import { computeShares } from './split';
import type { PersonId, Split, Transaction } from './types';

// R13/R16: the natural-language summary line in the Add Transaction modal.
export function splitModeLabel(type: Split['type']): string {
  switch (type) {
    case 'equal':
      return 'equally';
    case 'exact':
      return 'exactly';
    case 'percent':
      return 'by percentage';
  }
}

/** The "($XX.XX/person)" / "($80.00 - $20.00)" / "(20% + 80%)" parenthetical. */
export function formatSplitDetail(
  transaction: Pick<Transaction, 'amountCents' | 'participantIds' | 'split'>
): string {
  const { split, participantIds } = transaction;

  if (split.type === 'percent') {
    return participantIds.map(id => `${split.values[id] ?? 0}%`).join(' + ');
  }
  if (split.type === 'exact') {
    return participantIds.map(id => formatCents(split.values[id] ?? 0)).join(' - ');
  }

  const shares = computeShares(transaction);
  const perPersonCents = shares[participantIds[0]] ?? 0;
  return `${formatCents(perPersonCents)}/person`;
}

export function formatPayerLabel(
  payerId: PersonId,
  currentPersonId: PersonId,
  payerName: string
): string {
  return payerId === currentPersonId ? 'you' : payerName;
}
