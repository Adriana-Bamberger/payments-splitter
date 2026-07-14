import { describe, expect, it } from 'vitest';
import { isValidPersonName } from './validation';

describe('isValidPersonName', () => {
  it('accepts a first and last name', () => {
    expect(isValidPersonName('Ada Lovelace')).toBe(true);
  });

  it('rejects a single word', () => {
    expect(isValidPersonName('Ada')).toBe(false);
  });

  it('rejects empty or whitespace-only input', () => {
    expect(isValidPersonName('')).toBe(false);
    expect(isValidPersonName('   ')).toBe(false);
  });

  it('tolerates extra whitespace', () => {
    expect(isValidPersonName('  Ada   Lovelace  ')).toBe(true);
  });
});
