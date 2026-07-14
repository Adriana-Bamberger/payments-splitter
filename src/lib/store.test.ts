import { beforeEach, describe, expect, it } from 'vitest';
import { clearSession, createLocalGroupStore, getSession, setSession } from './store';

beforeEach(() => {
  localStorage.clear();
});

describe('createLocalGroupStore', () => {
  it('creates a group with the creator as its first person', async () => {
    const store = createLocalGroupStore();
    const { group, person } = await store.createGroup('Flatmates', 'Ada');

    expect(group.name).toBe('Flatmates');
    expect(group.people).toEqual([person]);
    expect(person.name).toBe('Ada');
    expect(group.code).toMatch(/^[a-z0-9]{3}-[a-z0-9]{3}-[a-z0-9]{3}$/);
    expect(group.settledAt).toBeNull();
  });

  it('persists the group so it can be fetched by code', async () => {
    const store = createLocalGroupStore();
    const { group } = await store.createGroup('Flatmates', 'Ada');

    const fetched = await store.getGroup(group.code);
    expect(fetched).toEqual(group);
  });

  it('returns null for an unknown code', async () => {
    const store = createLocalGroupStore();
    expect(await store.getGroup('zzz-zzz-zzz')).toBeNull();
  });

  it('lets a new person join an existing group', async () => {
    const store = createLocalGroupStore();
    const { group } = await store.createGroup('Flatmates', 'Ada');

    const result = await store.joinGroup(group.code, 'Bob');
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected join to succeed');

    expect(result.group.people.map(p => p.name)).toEqual(['Ada', 'Bob']);
  });

  it('rejects joining with a code that does not exist', async () => {
    const store = createLocalGroupStore();
    const result = await store.joinGroup('zzz-zzz-zzz', 'Bob');
    expect(result).toEqual({ ok: false, error: 'not_found' });
  });

  it('rejects a duplicate name within the same group (case-insensitive)', async () => {
    const store = createLocalGroupStore();
    const { group } = await store.createGroup('Flatmates', 'Ada');

    const result = await store.joinGroup(group.code, 'ada');
    expect(result).toEqual({ ok: false, error: 'duplicate_name' });
  });

  it('saveGroup persists updates for later retrieval', async () => {
    const store = createLocalGroupStore();
    const { group } = await store.createGroup('Flatmates', 'Ada');

    const updated = { ...group, name: 'Renamed Group' };
    await store.saveGroup(updated);

    expect((await store.getGroup(group.code))?.name).toBe('Renamed Group');
  });
});

describe('session cache', () => {
  it('returns null when no session is stored', () => {
    expect(getSession()).toBeNull();
  });

  it('round-trips a stored session', () => {
    setSession({ groupCode: 'j6d-8gh-skd', userName: 'Ada' });
    expect(getSession()).toEqual({ groupCode: 'j6d-8gh-skd', userName: 'Ada' });
  });

  it('clears the stored session', () => {
    setSession({ groupCode: 'j6d-8gh-skd', userName: 'Ada' });
    clearSession();
    expect(getSession()).toBeNull();
  });
});
