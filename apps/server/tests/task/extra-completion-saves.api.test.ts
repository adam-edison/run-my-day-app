import { describe, expect, it } from 'vitest';

import { openCleanKitchen } from '../_fixtures/task/clean-kitchen';
import { openTaskApi } from '../_fixtures/task/task-api';

const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('extra completions by other requests through the API', () => {
  it('keeps the due date when a device deleted the last open step early, and its save arrives on the due date', async () => {
    const { client, clock, id, dishesId } = await openCleanKitchen(floorId);
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    });
    const due = { date: '2026-12-13', time: null, isOptional: false };
    await client.post('/rpc/tasks/update').send({ json: { id, due, extraCompletions: true } });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: null } });
    clock.currentTime = new Date('2026-12-13T09:00:00.000Z');

    const saved = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        isExtra: true,
        stepChanges: {
          groups: { added: [], changed: [], deletedIds: [] },
          steps: { added: [], changed: [], deletedIds: [floorId] },
        },
      },
    });

    expect(saved.body.json.task).toMatchObject({ status: 'ready', due, completionCount: 1 });
  });

  it('completes tasks with the setting on before any day and time settings are saved', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const book = await client.post('/rpc/tasks/create').send({ json: { title: 'Read a book' } });
    const rent = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const due = { date: '2026-12-10', time: null, isOptional: false };
    const [bookId, rentId] = [book.body.json.id, rent.body.json.id];
    await client.post('/rpc/tasks/update').send({ json: { id: bookId, extraCompletions: true } });
    await client
      .post('/rpc/tasks/update')
      .send({ json: { id: rentId, due, extraCompletions: true } });

    const withoutDue = await client.post('/rpc/tasks/complete').send({ json: { id: bookId } });
    const withDue = await client.post('/rpc/tasks/complete').send({ json: { id: rentId } });

    expect(withoutDue.body.json).toMatchObject({ status: 'ready', completionCount: 1 });
    expect(withDue.body.json).toMatchObject({ status: 'done', completionCount: 1 });
  });
});
