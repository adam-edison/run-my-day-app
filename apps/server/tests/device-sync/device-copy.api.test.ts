import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('the copy of a user’s data for a device', () => {
  it('reads the tasks, routines, task views, playlists, blocks, and settings in one request', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    await client.post('/rpc/routines/create').send({ json: { name: 'Morning routine' } });
    await client.post('/rpc/playlists/create').send({ json: { name: 'Kitchen' } });
    await client.post('/rpc/blocks/create').send({ json: { name: 'Morning' } });
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '05:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    });

    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });
    const taskViews = await client.post('/rpc/taskViews/list').send({ json: {} });

    expect(copy.body.json).toEqual({
      tasks: [expect.objectContaining({ title: 'Pay rent' })],
      routines: [expect.objectContaining({ name: 'Morning routine' })],
      taskViews: taskViews.body.json,
      playlists: [expect.objectContaining({ name: 'Kitchen', entries: [] })],
      blocks: [expect.objectContaining({ name: 'Morning', entries: [] })],
      history: [expect.objectContaining({ timeZone: 'UTC' })],
    });
  });
});
