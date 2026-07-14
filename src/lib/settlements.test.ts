import { describe, expect, it } from 'vitest';
import { areAllSettlementsCompleted } from './settlements';
import type { Settlement } from './types';

function makeSettlement(overrides: Partial<Settlement>): Settlement {
  return { id: 's1', fromId: 'a', toId: 'b', amountCents: 1000, status: 'pending', ...overrides };
}

describe('areAllSettlementsCompleted', () => {
  it('is false for an empty list', () => {
    expect(areAllSettlementsCompleted([])).toBe(false);
  });

  it('is false when any settlement is not completed', () => {
    const settlements = [
      makeSettlement({ id: 's1', status: 'completed' }),
      makeSettlement({ id: 's2', status: 'in_progress' }),
    ];
    expect(areAllSettlementsCompleted(settlements)).toBe(false);
  });

  it('is true when every settlement is completed', () => {
    const settlements = [
      makeSettlement({ id: 's1', status: 'completed' }),
      makeSettlement({ id: 's2', status: 'completed' }),
    ];
    expect(areAllSettlementsCompleted(settlements)).toBe(true);
  });
});
