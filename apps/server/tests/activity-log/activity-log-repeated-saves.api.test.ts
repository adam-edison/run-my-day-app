import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('repeated task saves in the activity log', () => {
  it('records one edited event and one copy of a new step when the same save arrives twice', async () => {
    const clock = new ClockClientFake(new Date('2026-12-10T10:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const addedStep = {
      id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      title: 'Check the amount',
      estimateSeconds: 300,
    };
    const save = {
      id,
      title: 'Pay the rent',
      steps: [...steps, addedStep],
      due: null,
      editEventId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
    };

    clock.currentTime = new Date('2026-12-10T10:01:00.000Z');
    const first = await client.post('/rpc/tasks/update').send({ json: save });
    clock.currentTime = new Date('2026-12-10T10:01:02.000Z');
    const second = await client.post('/rpc/tasks/update').send({ json: save });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([first.status, second.status, list.status]).toEqual([200, 200, 200]);
    expect(second.body.json).toEqual({
      task: { ...create.body.json, title: 'Pay the rent', steps: [...steps, addedStep] },
      editEventId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
    });
    expect(list.body.json.slice(1)).toEqual([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-10T10:01:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: {
          title: { old: 'Pay rent', new: 'Pay the rent' },
          steps: { old: steps, new: [...steps, addedStep] },
        },
      },
    ]);
  });

  it("starts a new event under a new ID when the save's event closed 5 minutes ago", async () => {
    const clock = new ClockClientFake(new Date('2026-12-10T10:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const editEventId = '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e';

    await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Pay the rent', steps, due: null, editEventId },
    });
    clock.currentTime = new Date('2026-12-10T10:05:01.000Z');
    const second = await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Pay December rent', steps, due: null, editEventId },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(second.body.json.editEventId).not.toBe(editEventId);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: editEventId,
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
      },
      {
        id: second.body.json.editEventId,
        occurredAt: '2026-12-10T10:05:01.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { title: { old: 'Pay the rent', new: 'Pay December rent' } },
      },
    ]);
  });
});
