import { describe, expect, it } from 'vitest';

import { addRoutine, openRoutineApi } from '../_fixtures/routine/routine-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('routine run API', () => {
  it('records pause and resume activity events', async () => {
    const client = openRoutineApi(userId);
    const id = await addRoutine(client, 'Morning routine');

    const paused = await client.post('/rpc/routines/pauseRun').send({ json: { id } });
    const resumed = await client.post('/rpc/routines/resumeRun').send({ json: { id } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([paused.status, resumed.status]).toEqual([200, 200]);
    expect(log.body.json).toEqual([
      expect.objectContaining({
        itemType: 'routine',
        itemId: id,
        eventType: 'runPaused',
        changes: {},
      }),
      expect.objectContaining({
        itemType: 'routine',
        itemId: id,
        eventType: 'runResumed',
        changes: {},
      }),
    ]);
  });
});
