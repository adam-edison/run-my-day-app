import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('a step that ended while the app was closed, in the task API', () => {
  it.each(['oweAll', 'stayOverdue'])(
    'completes "Water plants" at 23:50 on Monday when the save arrives on Tuesday, and Undo makes it due on Monday again, with %s',
    async ifMissed => {
      const client = openTaskApi(
        '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        new Date('2026-12-15T08:00:00.000Z')
      ).set('X-CSRF-Token', 'orpc');
      await client.post('/rpc/dayAndTime/save').send({
        json: {
          dayStartsAt: '00:00',
          timeZoneMode: 'fixed',
          timeZone: 'Etc/UTC',
          firstDayOfWeek: 'monday',
        },
      });
      const create = await client
        .post('/rpc/tasks/create')
        .send({ json: { title: 'Water plants' } });
      const { id, steps } = create.body.json;
      await client.post('/rpc/tasks/update').send({
        json: {
          id,
          title: 'Water plants',
          groups: [],
          steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 600, groupId: null }],
          due: { date: '2026-12-14', time: null, isOptional: false },
          repeat: {
            type: 'dueDates',
            ifMissed,
            rule: { frequency: 'daily', interval: 1, skipWeekends: false },
            ends: { type: 'never' },
          },
        },
      });

      const changeId = '11111111-1111-4111-8111-111111111111';
      const marked = await client.post('/rpc/tasks/markStepDone').send({
        json: {
          id,
          stepId: steps[0].id,
          timeSpentSeconds: 600,
          doneAt: '2026-12-14T23:50:00.000Z',
          changeId,
        },
      });
      const list = await client.post('/rpc/activityLog/list').send({ json: {} });
      const undone = await client
        .post('/rpc/tasks/undoCompletion')
        .send({ json: { id, completionId: changeId } });

      expect(marked.status).toBe(200);
      expect(marked.body.json).toMatchObject({
        status: 'ready',
        lastCompletedAt: '2026-12-14T23:50:00.000Z',
        completionCount: 1,
        due: { date: '2026-12-15' },
        steps: [{ status: 'ready' }],
      });
      expect(list.body.json).toContainEqual(
        expect.objectContaining({
          itemType: 'task',
          eventType: 'statusChanged',
          occurredAt: '2026-12-14T23:50:00.000Z',
        })
      );
      expect(undone.body.json).toMatchObject({
        status: 'ready',
        lastCompletedAt: null,
        completionCount: 0,
        due: { date: '2026-12-14' },
      });
    }
  );

  it('completes "Buy stamps" at the time of the server when the device sends a later time', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-15T08:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;

    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: steps[0].id,
        timeSpentSeconds: 600,
        doneAt: '2026-12-15T09:00:00.000Z',
      },
    });

    expect(marked.body.json).toMatchObject({
      status: 'done',
      lastCompletedAt: '2026-12-15T08:00:00.000Z',
    });
  });
});
