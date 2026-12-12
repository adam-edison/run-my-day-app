import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task repeat API', () => {
  it('completes "Water plants" late on Thursday the 4th and moves it to Monday the 8th by due date', async () => {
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
        steps: [
          { id: steps[0].id, title: 'Fill the can', estimateSeconds: 120 },
          { title: 'Water', estimateSeconds: 300 },
        ],
        due: { date: '2026-06-01', time: '08:00' },
        repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' },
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
      due: { date: '2026-06-08', time: '08:00' },
      steps: [
        {
          id: fillStep.id,
          title: 'Fill the can',
          estimateSeconds: 120,
          status: 'ready',
          timeSpentSeconds: null,
        },
        {
          id: waterStep.id,
          title: 'Water',
          estimateSeconds: 300,
          status: 'ready',
          timeSpentSeconds: null,
        },
      ],
    });
  });

  it('completes "Water plants" late on Thursday the 4th and moves it to Thursday the 11th by completion date', async () => {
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
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300 }],
        due: { date: '2026-06-01', time: null },
        repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'completionDate' },
      },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 300 },
    });

    expect(marked.status).toBe(200);
    expect(marked.body.json).toMatchObject({
      status: 'ready',
      due: { date: '2026-06-11', time: null },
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
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300 }],
        due: { date: '2026-06-01', time: null },
        repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'completionDate' },
      },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 300 },
    });

    expect([settings.status, marked.status]).toEqual([200, 200]);
    expect(marked.body.json.due).toEqual({ date: '2026-06-12', time: null });
  });

  it('refuses a repeat on a task without a due date and keeps the task one-time', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300 }],
        due: null,
        repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' },
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.repeat).toBeNull();
  });

  it('keeps a Done task Done with its typed due date when a repeat is added to it', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 600 },
    });
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Buy stamps',
        steps: [{ id: steps[0].id, title: 'Buy stamps', estimateSeconds: 300 }],
        due: { date: '2026-06-20', time: null },
        repeat: { rule: { frequency: 'weekly', interval: 1, days: [] }, basis: 'dueDate' },
      },
    });

    expect(update.status).toBe(200);
    expect(update.body.json.task).toMatchObject({
      status: 'done',
      due: { date: '2026-06-20', time: null },
      steps: [{ status: 'done', timeSpentSeconds: 600 }],
    });
  });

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
        repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' },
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
