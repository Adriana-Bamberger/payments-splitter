import { generateGroupCode } from './groupCode';
import type { Group, Person } from './types';

export type JoinResult =
  { ok: true; group: Group; person: Person } | { ok: false; error: 'not_found' | 'duplicate_name' };

// Abstraction over group persistence so the UI can be built against a local
// implementation now and swapped for the Option B API client in Phase 6
// without touching any calling code.
export interface GroupStore {
  createGroup(groupName: string, creatorName: string): Promise<{ group: Group; person: Person }>;
  getGroup(code: string): Promise<Group | null>;
  joinGroup(code: string, name: string): Promise<JoinResult>;
  saveGroup(group: Group): Promise<Group>;
}

function createPerson(name: string): Person {
  return { id: crypto.randomUUID(), name };
}

const GROUP_STORAGE_PREFIX = 'payments-splitter:group:';

function readGroup(code: string): Group | null {
  const raw = localStorage.getItem(GROUP_STORAGE_PREFIX + code);
  return raw ? (JSON.parse(raw) as Group) : null;
}

function writeGroup(group: Group): void {
  localStorage.setItem(GROUP_STORAGE_PREFIX + group.code, JSON.stringify(group));
}

export function createLocalGroupStore(): GroupStore {
  return {
    async createGroup(groupName, creatorName) {
      let code = generateGroupCode();
      while (readGroup(code)) code = generateGroupCode();

      const person = createPerson(creatorName);
      const group: Group = {
        code,
        name: groupName,
        people: [person],
        transactions: [],
        settledAt: null,
        settlements: [],
      };
      writeGroup(group);
      return { group, person };
    },

    async getGroup(code) {
      return readGroup(code);
    },

    async joinGroup(code, name) {
      const group = readGroup(code);
      if (!group) return { ok: false, error: 'not_found' };

      // R5: names are unique within a group — reject rather than silently
      // auto-suffix, since a renamed identity is more confusing than an error.
      const isDuplicate = group.people.some(p => p.name.toLowerCase() === name.toLowerCase());
      if (isDuplicate) return { ok: false, error: 'duplicate_name' };

      const person = createPerson(name);
      group.people.push(person);
      writeGroup(group);
      return { ok: true, group, person };
    },

    async saveGroup(group) {
      writeGroup(group);
      return group;
    },
  };
}

// Talks to the Express + lowdb server (Phase 6) via Vite's dev proxy, so
// join-by-code works across devices on the same network, not just this browser.
export function createApiGroupStore(): GroupStore {
  return {
    async createGroup(groupName, creatorName) {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupName, creatorName }),
      });
      if (!res.ok) throw new Error(`Failed to create group (${res.status})`);
      return res.json();
    },

    async getGroup(code) {
      const res = await fetch(`/api/groups/${code}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Failed to fetch group ${code} (${res.status})`);
      return res.json();
    },

    async joinGroup(code, name) {
      const res = await fetch(`/api/groups/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.status === 404) return { ok: false, error: 'not_found' };
      if (res.status === 409) return { ok: false, error: 'duplicate_name' };
      if (!res.ok) throw new Error(`Failed to join group ${code} (${res.status})`);
      const { group, person } = await res.json();
      return { ok: true, group, person };
    },

    async saveGroup(group) {
      const res = await fetch(`/api/groups/${group.code}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(group),
      });
      if (!res.ok) throw new Error(`Failed to save group ${group.code} (${res.status})`);
      return res.json();
    },
  };
}

export const store: GroupStore = createApiGroupStore();

// R27: client-side cache of "which group/name am I currently in", kept
// separately from group data itself so it survives regardless of which
// GroupStore implementation is backing group persistence.
const SESSION_STORAGE_KEY = 'payments-splitter:session';

export type Session = { groupCode: string; userName: string };

export function getSession(): Session | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
}

export function setSession(session: Session): void {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}
