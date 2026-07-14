import { describe, expect, it } from 'vitest';
import { formatGroupCodeInput, generateGroupCode, isValidGroupCodeFormat } from './groupCode';

describe('generateGroupCode', () => {
  it('produces the xxx-xxx-xxx shape', () => {
    expect(generateGroupCode()).toMatch(/^[a-z0-9]{3}-[a-z0-9]{3}-[a-z0-9]{3}$/);
  });

  it('never contains ambiguous characters (l, o, 0, 1)', () => {
    for (let i = 0; i < 200; i++) {
      expect(generateGroupCode()).not.toMatch(/[lo01]/);
    }
  });

  it('generates different codes across calls', () => {
    const codes = new Set(Array.from({ length: 50 }, generateGroupCode));
    expect(codes.size).toBeGreaterThan(1);
  });
});

describe('isValidGroupCodeFormat', () => {
  it('accepts a well-formed code', () => {
    expect(isValidGroupCodeFormat('j6d-8gh-skd')).toBe(true);
  });

  it('rejects malformed codes', () => {
    expect(isValidGroupCodeFormat('j6d8ghskd')).toBe(false);
    expect(isValidGroupCodeFormat('j6d-8gh')).toBe(false);
    expect(isValidGroupCodeFormat('J6D-8GH-SKD')).toBe(false);
    expect(isValidGroupCodeFormat('')).toBe(false);
  });
});

describe('formatGroupCodeInput', () => {
  it('inserts dashes every 3 characters', () => {
    expect(formatGroupCodeInput('j6d8ghskd')).toBe('j6d-8gh-skd');
  });

  it('lowercases and strips invalid characters', () => {
    expect(formatGroupCodeInput('J6D 8gh!skd')).toBe('j6d-8gh-skd');
  });

  it('truncates beyond 9 characters', () => {
    expect(formatGroupCodeInput('j6d8ghskdextra')).toBe('j6d-8gh-skd');
  });

  it('handles partial input', () => {
    expect(formatGroupCodeInput('j6')).toBe('j6');
    expect(formatGroupCodeInput('j6d8')).toBe('j6d-8');
  });
});
