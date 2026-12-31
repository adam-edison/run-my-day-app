import { describe, expect, it } from 'vitest';

import { createPushUps } from '../_fixtures/task/push-ups';

describe('the run events of a deleted step', () => {
  it('keeps the 2 finished loops of "10 push-ups" after the step is deleted from its task', async () => {
    const { client, task, id, stepId } = await createPushUps();
    const place = {
      position: 0,
      entryKey: '0:entry',
      routines: [],
      groups: [],
      loopNumber: 1,
      loopCount: 1,
    };
    const stepRun = {
      taskId: id,
      stepId,
      estimateSeconds: 60,
      outcome: 'done',
      pausedSeconds: 0,
      addedSeconds: 0,
      place,
    };
    await client.post('/rpc/activityLog/recordRunEnd').send({
      json: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        endedAt: '2026-12-10T07:03:00.000Z',
        outcome: 'incomplete',
        stepRuns: [
          { ...stepRun, startedAt: '2026-12-10T07:00:00.000Z', realSeconds: 50 },
          { ...stepRun, startedAt: '2026-12-10T07:01:00.000Z', realSeconds: 55 },
        ],
      },
    });
    const stretch = { title: 'Stretch', estimateSeconds: 60, groupId: null };

    await client.post('/rpc/tasks/update').send({ json: { ...task, steps: [stretch] } });
    const saved = await client.post('/rpc/tasks/get').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(saved.body.json.steps).toMatchObject([{ title: 'Stretch' }]);
    expect(
      list.body.json
        .filter((event: { eventType: string }) => event.eventType === 'run')
        .map((event: { itemId: string; changes: object }) => [event.itemId, event.changes])
    ).toEqual([
      [stepId, expect.objectContaining({ outcome: 'done', realSeconds: 50 })],
      [stepId, expect.objectContaining({ outcome: 'done', realSeconds: 55 })],
    ]);
  });
});
