import { describe, expect, it } from 'vitest';
import { simplifyDebts } from './simplify';

function totalsByPerson(payments: ReturnType<typeof simplifyDebts>) {
  const totals: Record<string, number> = {};
  for (const { fromId, toId, amountCents } of payments) {
    totals[fromId] = (totals[fromId] ?? 0) - amountCents;
    totals[toId] = (totals[toId] ?? 0) + amountCents;
  }
  return totals;
}

describe('simplifyDebts', () => {
  it('returns nothing when everyone is already settled', () => {
    expect(simplifyDebts({ a: 0, b: 0 })).toEqual([]);
  });

  it('produces a single payment for a simple two-person debt', () => {
    const payments = simplifyDebts({ a: 5000, b: -5000 });
    expect(payments).toEqual([{ fromId: 'b', toId: 'a', amountCents: 5000 }]);
  });

  it('settles a three-person cycle in at most n-1 payments', () => {
    const balances = { a: 3000, b: -1000, c: -2000 };
    const payments = simplifyDebts(balances);
    expect(payments.length).toBeLessThanOrEqual(2);
    expect(totalsByPerson(payments)).toEqual(balances);
  });

  it('reproduces the original balances exactly for a larger random-ish group', () => {
    const balances = { a: 10000, b: 5000, c: -7000, d: -3000, e: -5000 };
    const payments = simplifyDebts(balances);
    expect(payments.length).toBeLessThanOrEqual(Object.keys(balances).length - 1);
    expect(totalsByPerson(payments)).toEqual(balances);
  });
});
