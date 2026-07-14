import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, getStoredTheme } from './theme';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('getStoredTheme', () => {
  it('defaults to light when nothing is stored', () => {
    expect(getStoredTheme()).toBe('light');
  });

  it('defaults to light for a corrupted value', () => {
    localStorage.setItem('payments-splitter:theme', 'garbage');
    expect(getStoredTheme()).toBe('light');
  });

  it('reads back a stored dark preference', () => {
    localStorage.setItem('payments-splitter:theme', 'dark');
    expect(getStoredTheme()).toBe('dark');
  });
});

describe('applyTheme', () => {
  it('adds the dark class and persists dark', () => {
    applyTheme('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(getStoredTheme()).toBe('dark');
  });

  it('removes the dark class and persists light', () => {
    document.documentElement.classList.add('dark');
    applyTheme('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(getStoredTheme()).toBe('light');
  });
});
