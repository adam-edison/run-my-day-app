import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('task edits from other editor visits in the activity log', () => {
  it('starts a new edited event when another visit edited the task in between', async () => {
    const clock = new ClockClientFake(new Date('2026-12-10T10:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const first = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay the rent',
        steps,
        due: null,
        repeat: null,
        editEventId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      },
    });
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay December rent',
        steps,
        due: null,
        repeat: null,
        editEventId: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
      },
    });
    const third = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay January rent',
        steps,
        due: null,
        repeat: null,
        editEventId: first.body.json.editEventId,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(third.body.json.editEventId).not.toBe(first.body.json.editEventId);
    expect(list.body.json.map((event: { changes: unknown }) => event.changes).slice(1)).toEqual([
      { title: { old: 'Pay rent', new: 'Pay the rent' } },
      { title: { old: 'Pay the rent', new: 'Pay December rent' } },
      { title: { old: 'Pay December rent', new: 'Pay January rent' } },
    ]);
  });
});
