import { describe, expect, it } from 'vitest';

import { createPushUps } from '../_fixtures/task/push-ups';

const middleLoop = {
  completionCount: 0,
  roundCount: 1,
  loopCount: 3,
  isLastOfStep: false,
  isLastOfTask: false,
};
const lastLoop = { ...middleLoop, isLastOfStep: true, isLastOfTask: true };

describe('the loops of a run through the API', () => {
  it("completes the task after the run's loop 3 when the loops change from 3 to 1 after loop 1", async () => {
    const { client, task, pushUps, id, stepId } = await createPushUps();
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 100, run: middleLoop } });
    await client
      .post('/rpc/tasks/update')
      .send({ json: { ...task, steps: [{ ...pushUps, loopCount: 1 }] } });

    const second = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 110, run: middleLoop } });
    const third = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 120, run: lastLoop } });

    expect(second.body.json).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready', loopCount: 1, finishedLoops: 2 }],
    });
    expect(third.body.json).toMatchObject({
      status: 'done',
      completionCount: 1,
      steps: [{ status: 'done', loopCount: 1, timeSpentSeconds: 330 }],
    });
  });

  it('completes the task at the last loop of the run, and leaves a step added during the run Ready', async () => {
    const { client, task, pushUps, id, stepId } = await createPushUps();
    const stretch = { title: 'Stretch', estimateSeconds: 60, groupId: null };
    await client
      .post('/rpc/tasks/update')
      .send({ json: { ...task, steps: [{ ...pushUps, loopCount: 1 }, stretch] } });

    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 100, run: { ...lastLoop, loopCount: 1 } } });

    expect(marked.body.json).toMatchObject({
      status: 'done',
      steps: [{ status: 'done' }, { title: 'Stretch', status: 'ready' }],
    });
  });

  it('completes the task at the last loop of the run when its step was deleted during the run', async () => {
    const { client, task, id, stepId } = await createPushUps();
    const stretch = { title: 'Stretch', estimateSeconds: 60, groupId: null };
    await client.post('/rpc/tasks/update').send({ json: { ...task, steps: [stretch] } });

    const middle = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 100, run: middleLoop } });
    const last = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 100, run: lastLoop } });

    expect(middle.status).toBe(404);
    expect(last.body.json).toMatchObject({ status: 'done', completionCount: 1 });
  });

  it('changes nothing and records nothing for a loop of a run after the task was completed by hand', async () => {
    const { client, id, stepId } = await createPushUps();
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const before = await client.post('/rpc/activityLog/list').send({ json: {} });

    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 100, run: lastLoop } });
    const after = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(marked.status).toBe(200);
    expect(marked.body.json).toEqual(completed.body.json);
    expect(marked.body.json.completionCount).toBe(1);
    expect(after.body.json).toEqual(before.body.json);
  });

  it('takes the count back when a completion is undone', async () => {
    const { client, id } = await createPushUps();
    const { body } = await client.post('/rpc/tasks/get').send({ json: { id } });
    const { status, steps, due, repeat, lastCompletedAt, completionCount } = body.json;
    const [{ timeSpentSeconds, finishedRounds, finishedLoops, ...step }] = steps;
    const progress = {
      id: step.id,
      status: step.status,
      timeSpentSeconds,
      finishedRounds,
      finishedLoops,
    };
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });

    const undone = await client.post('/rpc/tasks/restoreProgress').send({
      json: { id, status, steps: [progress], due, repeat, lastCompletedAt, completionCount },
    });

    expect([completed.body.json.completionCount, undone.body.json.completionCount]).toEqual([1, 0]);
  });
});
