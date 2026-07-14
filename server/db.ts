import { JSONFilePreset } from 'lowdb/node';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Group } from '../src/lib/types.js';

type Schema = { groups: Record<string, Group> };

const dirname = path.dirname(fileURLToPath(import.meta.url));

export function getDb() {
  return JSONFilePreset<Schema>(path.join(dirname, 'db.json'), { groups: {} });
}
