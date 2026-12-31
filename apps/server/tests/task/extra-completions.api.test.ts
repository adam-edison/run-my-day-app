import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApi, openTaskApiWithClock } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const changeId = '11111111-1111-4111-8111-111111111111';
const redoId = '22222222-2222-4222-8222-222222222222';
const dayAndTime = {
  dayStartsAt: '04:00',
  timeZoneMode: 'fixed',
  timeZone: 'UTC',
  firstDayOfWeek: 'monday',
};
const daily = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'never' },
};
const dueDec19 = { date: '2026-12-19', time: null, isOptional: false };

describe('extra completions API', () => {
  it('records the changed setting as one edit, and keeps it after a save that does not name it', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Meditate' } });
    const { id } = create.body.json;

    await client.post('/rpc/tasks/update').send({ json: { id, extraCompletions: true } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    await client.post('/rpc/tasks/update').send({ json: { id, title: 'Meditate in silence' } });
    const saved = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(log.body.json.slice(1)).toEqual([
      expect.objectContaining({
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { extraCompletions: { old: false, new: true } },
      }),
    ]);
    expect(saved.body.json).toMatchObject({ title: 'Meditate in silence', extraCompletions: true });
  });

  it('refuses a setting that is not true or false, and a changed setting of a Done task', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Meditate' } });
    const { id } = create.body.json;

    const wrongValue = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, extraCompletions: 'yes' } });
    await client.post('/rpc/tasks/complete').send({ json: { id } });
    const locked = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, extraCompletions: true } });

    expect([wrongValue.status, locked.status]).toEqual([400, 423]);
  });

  it('counts an early completion once when it is sent twice, logs one extra completion, removes it with an undo, and logs it again when it is redone', async () => {
    const clock = new ClockClientFake(new Date('2026-12-18T19:20:00.000Z'));
    const client = openTaskApiWithClock(userId, clock).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/dayAndTime/save').send({ json: dayAndTime });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Meditate' } });
    const { id } = create.body.json;
    const settings = { due: dueDec19, repeat: daily, extraCompletions: true };
    await client.post('/rpc/tasks/update').send({ json: { id, ...settings } });
    const logBefore = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-12-18T19:21:00.000Z');

    const completion = { json: { id, changeId } };
    await client.post('/rpc/tasks/complete').send(completion);
    const again = await client.post('/rpc/tasks/complete').send(completion);
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const undone = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: changeId } });
    const logAfterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });
    await client.post('/rpc/tasks/complete').send({ json: { id, changeId: redoId } });
    const logAfterRedo = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(again.body.json).toMatchObject({ status: 'ready', due: dueDec19, completionCount: 1 });
    const newTaskEvents = log.body.json
      .slice(logBefore.body.json.length)
      .filter((event: { itemType: string }) => event.itemType === 'task');
    expect(newTaskEvents).toEqual([
      expect.objectContaining({ eventType: 'extraCompletion', changes: { due: dueDec19 } }),
    ]);
    expect(undone.body.json).toMatchObject({ due: dueDec19, completionCount: 0 });
    expect(logAfterUndo.body.json).toEqual(logBefore.body.json);
    expect(logAfterRedo.body.json.at(-1)).toMatchObject({ eventType: 'extraCompletion' });
  });

  it('keeps the due date for an early completion that arrives after midnight, and moves it for one made on the due date', async () => {
    const clock = new ClockClientFake(new Date('2026-12-19T08:00:00.000Z'));
    const client = openTaskApiWithClock(userId, clock).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/dayAndTime/save').send({ json: dayAndTime });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Meditate' } });
    const { id } = create.body.json;
    const settings = { due: dueDec19, repeat: daily, extraCompletions: true };
    await client.post('/rpc/tasks/update').send({ json: { id, ...settings } });

    const early = await client.post('/rpc/tasks/complete').send({ json: { id, isExtra: true } });
    const onTime = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect(early.body.json).toMatchObject({ status: 'ready', due: { date: '2026-12-19' } });
    expect(onTime.body.json).toMatchObject({ status: 'ready', due: { date: '2026-12-20' } });
  });
});
