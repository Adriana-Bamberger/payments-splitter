import express from 'express';
import { generateGroupCode } from '../src/lib/groupCode.js';
import type { Group, Person } from '../src/lib/types.js';
import { getDb } from './db.js';

const PORT = 3001;

async function main() {
  const db = await getDb();
  const app = express();
  app.use(express.json());

  app.post('/api/groups', async (req, res) => {
    const { groupName, creatorName } = req.body as { groupName: string; creatorName: string };

    let code = generateGroupCode();
    while (db.data.groups[code]) code = generateGroupCode();

    const person: Person = { id: crypto.randomUUID(), name: creatorName };
    const group: Group = {
      code,
      name: groupName,
      people: [person],
      transactions: [],
      settledAt: null,
      settlements: [],
    };

    db.data.groups[code] = group;
    await db.write();
    res.status(201).json({ group, person });
  });

  app.get('/api/groups/:code', async (req, res) => {
    const group = db.data.groups[req.params.code];
    if (!group) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.json(group);
  });

  // R5: names are unique within a group — reject rather than silently
  // auto-suffix, since a renamed identity is more confusing than an error.
  app.post('/api/groups/:code/join', async (req, res) => {
    const group = db.data.groups[req.params.code];
    if (!group) {
      res.status(404).json({ error: 'not_found' });
      return;
    }

    const { name } = req.body as { name: string };
    const isDuplicate = group.people.some(p => p.name.toLowerCase() === name.toLowerCase());
    if (isDuplicate) {
      res.status(409).json({ error: 'duplicate_name' });
      return;
    }

    const person: Person = { id: crypto.randomUUID(), name };
    group.people.push(person);
    await db.write();
    res.json({ group, person });
  });

  app.put('/api/groups/:code', async (req, res) => {
    if (!db.data.groups[req.params.code]) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    const group = req.body as Group;
    db.data.groups[req.params.code] = group;
    await db.write();
    res.json(group);
  });

  app.listen(PORT, () => {
    console.log(`Payments Splitter API listening on http://localhost:${PORT}`);
  });
}

main();
