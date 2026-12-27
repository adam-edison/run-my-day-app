import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApi, openTaskApiWithClock } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const changeId = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const noonOnWednesday = new Date('2026-12-16T12:00:00.000Z');

describe('date moves and archives of a task through the API', () => {
  it('counts a postponed task, and takes the count, the date, and the History event back on undo', async () => {
    const clock = new ClockClientFake(noonOnWednesday);
    const client = openTaskApiWithClock(userId, clock).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id } = create.body.json;
    const today = { date: '2026-12-16', time: '09:00', isOptional: false };
    const tomorrow = { ...today, date: '2026-12-17' };
    await client.post('/rpc/tasks/update').send({ json: { id, due: today } });
    const logBefore = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-12-16T12:05:00.000Z');

    const moved = await client.post('/rpc/tasks/update').send({
      json: { id, due: tomorrow, editEventId: null, changeId, postponeChange: 1 },
    });
    const logAfterMove = await client.post('/rpc/activityLog/list').send({ json: {} });
    const undone = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: changeId } });
    const logAfterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(moved.body.json.task).toMatchObject({ due: tomorrow, postponeCount: 1 });
    expect(logAfterMove.body.json).toHaveLength(logBefore.body.json.length + 1);
    expect(undone.body.json).toMatchObject({ due: today, postponeCount: 0 });
    expect(logAfterUndo.body.json).toEqual(logBefore.body.json);
  });

  it('moves a Started recurring task to its next date once when the change is sent twice, and brings its progress back on undo', async () => {
    const clock = new ClockClientFake(noonOnWednesday);
    const client = openTaskApiWithClock(userId, clock).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishes' } });
    const { id, steps } = create.body.json;
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'afterCount', count: 3, completedCount: 0 },
    };
    const dishes = { id: steps[0].id, title: 'Dishes', estimateSeconds: 300 };
    const floor = { title: 'Floor', estimateSeconds: 300 };
    await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Dishes', status: 'started', due, repeat, steps: [dishes, floor] },
    });
    const done = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: steps[0].id, timeSpentSeconds: 60 } });
    const logBefore = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-12-16T12:05:00.000Z');
    const request = { json: { id, dueDate: '2026-12-17', postponeChange: 1, changeId } };

    const moved = await client.post('/rpc/tasks/moveToNextDate').send(request);
    const again = await client.post('/rpc/tasks/moveToNextDate').send(request);
    const undone = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: changeId } });
    const logAfterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(done.body.json.steps[0].status).toBe('done');
    expect(moved.body.json).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-17' },
      repeat: { ends: { completedCount: 0 } },
      steps: [{ status: 'ready' }, { status: 'ready' }],
      completionCount: 0,
      postponeCount: 1,
    });
    expect(again.body.json).toEqual(moved.body.json);
    expect(undone.body.json).toMatchObject({
      status: 'started',
      due,
      steps: [{ status: 'done', timeSpentSeconds: 60 }, { status: 'ready' }],
      postponeCount: 0,
    });
    expect(logAfterUndo.body.json).toEqual(logBefore.body.json);
  });

  it('gives an archived Done task its status back, and removes the archive from the History', async () => {
    const clock = new ClockClientFake(noonOnWednesday);
    const client = openTaskApiWithClock(userId, clock).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id } = create.body.json;
    const done = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const logBefore = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-12-16T12:05:00.000Z');

    const archived = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, status: 'archived', editEventId: null, changeId } });
    const undone = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: changeId } });
    const logAfterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(archived.body.json.task.status).toBe('archived');
    expect(undone.body.json).toEqual(done.body.json);
    expect(logAfterUndo.body.json).toEqual(logBefore.body.json);
  });

  it('refuses a next date for a Done task, and for a date after the end date of the repeat', async () => {
    const client = openTaskApi(userId, noonOnWednesday).set('X-CSRF-Token', 'orpc');
    const first = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const doneId = first.body.json.id;
    await client.post('/rpc/tasks/complete').send({ json: { id: doneId } });
    const second = await client.post('/rpc/tasks/create').send({ json: { title: 'Vitamins' } });
    const endingId = second.body.json.id;
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'onDate', date: '2026-12-16' },
    };
    const due = { date: '2026-12-16', time: null, isOptional: false };
    await client.post('/rpc/tasks/update').send({ json: { id: endingId, due, repeat } });

    const locked = await client
      .post('/rpc/tasks/moveToNextDate')
      .send({ json: { id: doneId, dueDate: '2026-12-17' } });
    const ended = await client
      .post('/rpc/tasks/moveToNextDate')
      .send({ json: { id: endingId, dueDate: '2026-12-17' } });

    expect([locked.status, ended.status]).toEqual([423, 400]);
  });
});
