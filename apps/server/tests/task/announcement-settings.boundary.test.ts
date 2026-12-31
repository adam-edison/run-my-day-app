import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('announcement settings with PostgreSQL', () => {
  it('creates a task with its settings on, and keeps them off after a save of another field and a Done step', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.226');
    const created = await client.post('/api/tasks').send({ title: 'Write report' });
    const path = `/api/tasks/${created.body.id}`;
    const [draft] = created.body.steps;
    const nothing = { added: [], changed: [], deletedIds: [] };
    const turnedOff = { ...nothing, changed: [{ id: draft.id, announcesStart: false }] };

    await client.patch(path).send({
      announcesResuming: false,
      stepChanges: { groups: nothing, steps: turnedOff },
    });
    await client.patch(path).send({ title: 'Write the report' });
    await client.post(`${path}/steps/${draft.id}/done`).send({ timeSpentSeconds: 60 });
    const saved = await client.get(path);

    expect(created.body).toMatchObject({
      announcesResuming: true,
      steps: [{ announcesStart: true }],
    });
    expect(saved.body).toMatchObject({
      title: 'Write the report',
      announcesResuming: false,
      steps: [{ announcesStart: false, status: 'done' }],
    });
  });

  it('creates a routine with its settings on, and keeps its end off after a rename', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.227');
    const created = await client.post('/api/routines').send({ name: 'Morning' });
    const path = `/api/routines/${created.body.id}`;

    const turnedOff = await client.patch(path).send({ announcesEnd: false });
    await client.patch(path).send({ name: 'Morning routine' });
    const saved = await client.get(path);

    expect(created.body).toMatchObject({ announcesStart: true, announcesEnd: true });
    expect(turnedOff.body).toMatchObject({ announcesStart: true, announcesEnd: false });
    expect(saved.body).toMatchObject({
      name: 'Morning routine',
      announcesStart: true,
      announcesEnd: false,
    });
  });
});
