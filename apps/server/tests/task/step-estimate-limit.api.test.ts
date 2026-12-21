import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('step estimate limit API', () => {
  it('saves a 24-hour estimate and refuses 25 hours and 24 h 0 m 1 s, keeping 24 hours', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Write the report' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    const statuses: number[] = [];

    for (const estimateSeconds of [86_400, 90_000, 86_401]) {
      const update = await client.post('/rpc/tasks/update').send({
        json: {
          id,
          due: null,
          repeat: null,
          title: 'Write the report',
          groups: [],
          steps: [{ id: stepId, title: 'Write the report', estimateSeconds, groupId: null }],
        },
      });
      statuses.push(update.status);
    }
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(statuses).toEqual([200, 400, 400]);
    expect(get.body.json.steps[0].estimateSeconds).toBe(86_400);
  });
});
