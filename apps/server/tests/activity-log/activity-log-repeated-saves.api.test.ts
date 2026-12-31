import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('repeated task saves in the activity log', () => {
  it('records one task edit, one added step event, and one copy of a new step when the same save arrives twice', async () => {
    const clock = new ClockClientFake(new Date('2026-12-10T10:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const addedStep = {
      id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      title: 'Check the amount',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const save = {
      id,
      title: 'Pay the rent',
      groups: [],
      steps: [...steps, addedStep],
      due: null,
      repeat: null,
      editEventId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
    };

    clock.currentTime = new Date('2026-12-10T10:01:00.000Z');
    const first = await client.post('/rpc/tasks/update').send({ json: save });
    clock.currentTime = new Date('2026-12-10T10:01:02.000Z');
    const second = await client.post('/rpc/tasks/update').send({ json: save });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([first.status, second.status, list.status]).toEqual([200, 200, 200]);
    expect(second.body.json).toEqual({
      task: {
        ...create.body.json,
        title: 'Pay the rent',
        steps: [
          ...create.body.json.steps,
          {
            ...addedStep,
            runsInBackground: false,
            status: 'ready',
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
      editEventId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
    });
    expect(list.body.json.slice(1)).toEqual([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-10T10:01:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:01:00.000Z',
        itemType: 'step',
        itemId: addedStep.id,
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Check the amount' },
          estimateSeconds: { old: null, new: 300 },
          loopCount: { old: null, new: 1 },
          waitForDone: { old: null, new: false },
          announcesStart: { old: null, new: true },
        },
      },
    ]);
  });
});
