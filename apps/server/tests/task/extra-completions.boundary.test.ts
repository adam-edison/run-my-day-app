import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const due = { date: '2099-12-17', time: null, isOptional: false };
const repeat = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'afterCount', count: 30, completedCount: 0 },
};

describe('extra completions with PostgreSQL', () => {
  it('creates a task with the setting off, and keeps it on after a save of another field', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.228');
    const created = await client.post('/api/tasks').send({ title: 'Meditate' });
    const path = `/api/tasks/${created.body.id}`;

    await client.patch(path).send({ extraCompletions: true });
    await client.patch(path).send({ title: 'Meditate in silence' });
    const saved = await client.get(path);

    expect(created.body.extraCompletions).toBe(false);
    expect(saved.body).toMatchObject({ title: 'Meditate in silence', extraCompletions: true });
  });

  it('keeps the due date, the count, and the postpone count when the last step is done early, and undoes it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.229');
    await client.put('/api/settings/day-and-time').send({
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'UTC',
      firstDayOfWeek: 'monday',
    });
    const created = await client.post('/api/tasks').send({ title: 'Meditate' });
    const path = `/api/tasks/${created.body.id}`;
    const [step] = created.body.steps;
    await client.patch(path).send({ due, repeat, extraCompletions: true, postponeChange: 1 });
    const logBefore = await client.get('/api/activity-log');
    const changeId = '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f6a';

    await client.post(`${path}/steps/${step.id}/done`).send({ timeSpentSeconds: 60, changeId });
    const saved = await client.get(path);
    const log = await client.get('/api/activity-log');
    const undone = await client.post(`${path}/completions/${changeId}/undo`).send({});
    const logAfterUndo = await client.get('/api/activity-log');

    expect(saved.body).toMatchObject({
      status: 'ready',
      due,
      repeat,
      postponeCount: 1,
      completionCount: 1,
      steps: [{ status: 'ready', timeSpentSeconds: null }],
    });
    expect(log.body).toContainEqual(
      expect.objectContaining({
        itemId: created.body.id,
        eventType: 'extraCompletion',
        changes: { due },
      })
    );
    expect(undone.body).toMatchObject({ due, repeat, postponeCount: 1, completionCount: 0 });
    expect(logAfterUndo.body).toEqual(logBefore.body);
  });
});
