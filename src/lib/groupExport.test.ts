import { describe, expect, it } from 'vitest';
import { groupExportFilename } from './groupExport';

describe('groupExportFilename', () => {
  it('slugifies the group name and strips dashes from the code', () => {
    expect(groupExportFilename({ name: 'Flatmates', code: 'j6d-8gh-skd' })).toBe(
      'flatmates-j6d8ghskd.json'
    );
  });

  it('slugifies spaces and punctuation', () => {
    expect(groupExportFilename({ name: "Ada's Birthday Trip!", code: 'j6d-8gh-skd' })).toBe(
      'ada-s-birthday-trip-j6d8ghskd.json'
    );
  });

  it('falls back to "group" for a name with no alphanumeric characters', () => {
    expect(groupExportFilename({ name: '!!!', code: 'j6d-8gh-skd' })).toBe('group-j6d8ghskd.json');
  });
});
