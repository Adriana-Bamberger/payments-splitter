import type { Group } from './types';

// R28: "groupname-j6d8ghskd.json"
export function groupExportFilename(group: Pick<Group, 'name' | 'code'>): string {
  const slug =
    group.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'group';
  return `${slug}-${group.code.replace(/-/g, '')}.json`;
}
