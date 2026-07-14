import type { PersonId, Transaction } from './types';

// R18: leftover cents from an uneven division go to the first N participants,
// in participantIds order (N = the remainder). Reused for percent splits below
// so there's a single documented remainder rule across the app.
export function splitEqually(
  amountCents: number,
  participantIds: PersonId[]
): Record<PersonId, number> {
  const count = participantIds.length;
  const base = Math.floor(amountCents / count);
  const remainder = amountCents - base * count;
  return Object.fromEntries(
    participantIds.map((id, index) => [id, base + (index < remainder ? 1 : 0)])
  );
}

function splitByPercent(
  amountCents: number,
  participantIds: PersonId[],
  percentValues: Record<PersonId, number>
): Record<PersonId, number> {
  const floored = participantIds.map(id => Math.floor((percentValues[id] / 100) * amountCents));
  const remainder = amountCents - floored.reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(
    participantIds.map((id, index) => [id, floored[index] + (index < remainder ? 1 : 0)])
  );
}

/** Cents remaining to allocate for a live "$X.XX left" indicator on the exact-amounts panel. */
export function exactSplitRemainderCents(
  amountCents: number,
  values: Record<PersonId, number>
): number {
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  return amountCents - total;
}

/** Percentage points remaining for a live "X% left" indicator on the percentage panel. */
export function percentRemainder(values: Record<PersonId, number>): number {
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  return 100 - total;
}

/** Resolves any split type into cents owed per participant, always summing to exactly amountCents. */
export function computeShares(
  transaction: Pick<Transaction, 'amountCents' | 'participantIds' | 'split'>
): Record<PersonId, number> {
  const { amountCents, participantIds, split } = transaction;
  switch (split.type) {
    case 'equal':
      return splitEqually(amountCents, participantIds);
    case 'exact':
      return split.values;
    case 'percent':
      return splitByPercent(amountCents, participantIds, split.values);
  }
}
