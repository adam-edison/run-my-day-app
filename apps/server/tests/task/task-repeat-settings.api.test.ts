import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task repeat API without day and time settings', () => {
  it('refuses to complete a recurring task before any day and time settings are saved', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300 }],
        due: { date: '2026-06-01', time: null },
        repeat: {
          type: 'rule',
          rule: { frequency: 'daily', interval: 7 },
          basis: 'dueDate',
          ifMissed: 'stayOverdue',
          ends: { type: 'never' },
        },
      },
    });
    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: steps[0].id, timeSpentSeconds: 300 } });

    expect(marked.status).toBe(412);
    expect(marked.body.json.message).toBe(
      'Save your day and time settings in Settings, then complete the task again.'
    );
  });
});
