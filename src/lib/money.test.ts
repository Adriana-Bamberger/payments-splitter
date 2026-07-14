import { describe, expect, it } from 'vitest';
import { dollarsToCents, formatCents } from './money';

describe('formatCents', () => {
  it('formats whole dollars as NZD', () => {
    expect(formatCents(5000)).toBe('$50.00');
  });

  it('formats cents', () => {
    expect(formatCents(1999)).toBe('$19.99');
  });

  it('formats zero', () => {
    expect(formatCents(0)).toBe('$0.00');
  });
});

describe('dollarsToCents', () => {
  it('parses a plain dollar amount', () => {
    expect(dollarsToCents('19.99')).toBe(1999);
  });

  it('parses a whole number', () => {
    expect(dollarsToCents('50')).toBe(5000);
  });

  it('rounds sub-cent float drift', () => {
    expect(dollarsToCents('0.1')).toBe(10);
    expect(dollarsToCents('19.999')).toBe(2000);
  });

  it('returns NaN for empty or non-numeric input', () => {
    expect(Number.isNaN(dollarsToCents(''))).toBe(true);
    expect(Number.isNaN(dollarsToCents('abc'))).toBe(true);
  });
});
