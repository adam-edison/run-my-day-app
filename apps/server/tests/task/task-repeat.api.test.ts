import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task repeat API', () => {
  it('completes "Water plants" late on Thursday the 4th and moves it to Monday the 8th, weekly on Monday', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        groups: [],
        steps: [
          {
            id: steps[0].id,
            title: 'Fill the can',
            estimateSeconds: 120,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
          { title: 'Water', estimateSeconds: 300, loopCount: 1, waitForDone: false, groupId: null },
        ],
        due: { date: '2026-06-01', time: '08:00', isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
      },
    });
    const [fillStep, waterStep] = update.body.json.task.steps;
    const first = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: fillStep.id, timeSpentSeconds: 180 },
    });
    const second = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: waterStep.id,
        timeSpentSeconds: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, first.status, second.status, get.status]).toEqual([200, 200, 200, 200]);
    expect(second.body.json).toEqual(get.body.json);
    expect(get.body.json).toEqual({
      ...update.body.json.task,
      status: 'ready',
      due: { date: '2026-06-08', time: '08:00', isOptional: false },
      lastCompletedAt: '2026-06-04T16:00:00.000Z',
      completionCount: 1,
      groups: [],
      steps: [
        {
          id: fillStep.id,
          title: 'Fill the can',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          runsInBackground: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: waterStep.id,
          title: 'Water',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          runsInBackground: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    });
  });

  it('completes "Water plants" late on Thursday the 4th and moves it to Thursday the 11th, 7 days after completion', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        groups: [],
        steps: [
          {
            id: steps[0].id,
            title: 'Water plants',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
        due: { date: '2026-06-01', time: null, isOptional: false },
        repeat: {
          type: 'completionDate',
          interval: 7,
          unit: 'days',
          ends: { type: 'never' },
        },
      },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 300 },
    });

    expect(marked.status).toBe(200);
    expect(marked.body.json).toMatchObject({
      status: 'ready',
      due: { date: '2026-06-11', time: null, isOptional: false },
      steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
    });
  });

  it('uses the saved time zone to find the completion date, a day later in Kiritimati', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const settings = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'Pacific/Kiritimati',
        firstDayOfWeek: 'monday',
      },
    });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        groups: [],
        steps: [
          {
            id: steps[0].id,
            title: 'Water plants',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
        due: { date: '2026-06-01', time: null, isOptional: false },
        repeat: {
          type: 'completionDate',
          interval: 7,
          unit: 'days',
          ends: { type: 'never' },
        },
      },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 300 },
    });

    expect([settings.status, marked.status]).toEqual([200, 200]);
    expect(marked.body.json.due).toEqual({ date: '2026-06-12', time: null, isOptional: false });
  });
});
