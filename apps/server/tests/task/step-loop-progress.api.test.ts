import { createPushUps } from '../_fixtures/task/push-ups';
import { describe, expect, it } from 'vitest';

describe('step loop progress API', () => {
  it('keeps "10 push-ups" Ready after 1 of 3 loops, and records the loop with its time', async () => {
    const { client, id, stepId } = await createPushUps();

    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 180 } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(marked.body.json).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready', finishedLoops: 1, timeSpentSeconds: 180 }],
    });
    expect(list.body.json.at(-1)).toMatchObject({
      itemId: stepId,
      eventType: 'loopEnded',
      changes: { finishedLoops: { old: 0, new: 1 }, loopTotal: 3, timeSpentSeconds: 180 },
    });
  });

  it('finishes the 2 loops left with their estimates when the task is completed', async () => {
    const { client, id, stepId } = await createPushUps();
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 180 } });

    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const events = list.body.json as { eventType: string; changes: object }[];

    expect(completed.body.json).toMatchObject({
      status: 'done',
      steps: [{ status: 'done', timeSpentSeconds: 420 }],
    });
    expect(
      events.filter(event => event.eventType === 'loopEnded').map(event => event.changes)
    ).toMatchObject([
      { finishedLoops: { old: 0, new: 1 }, timeSpentSeconds: 180 },
      { finishedLoops: { old: 1, new: 2 }, timeSpentSeconds: 120 },
      { finishedLoops: { old: 2, new: 3 }, timeSpentSeconds: 120 },
    ]);
  });

  it('writes no loop event for a loop that a run finished', async () => {
    const { client, id, stepId } = await createPushUps();

    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId,
        timeSpentSeconds: 100,
        run: {
          completionCount: 0,
          roundCount: 1,
          loopCount: 3,
          isLastOfStep: false,
          isLastOfTask: false,
        },
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const events = list.body.json as { eventType: string }[];

    expect(marked.body.json.steps).toMatchObject([{ finishedLoops: 1, timeSpentSeconds: 100 }]);
    expect(events.some(event => event.eventType === 'loopEnded')).toBe(false);
  });

  it('keeps 2 finished loops and the open task when the loops change from 3 to 1', async () => {
    const { client, task, pushUps, id, stepId } = await createPushUps();
    for (const timeSpentSeconds of [100, 110]) {
      await client.post('/rpc/tasks/markStepDone').send({ json: { id, stepId, timeSpentSeconds } });
    }

    const changed = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...task, steps: [{ ...pushUps, loopCount: 1 }] } });

    expect(changed.body.json.task).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready', loopCount: 1, finishedLoops: 2, timeSpentSeconds: 210 }],
    });
  });
});
