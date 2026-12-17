import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { toStepRequests } from '../_fixtures/task/step-requests';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('removing a repeat after one completion', () => {
  it.each([
    { removal: 'removing the repeat', clearDue: false },
    { removal: 'clearing the due date', clearDue: true },
  ])(
    'brings back 1 done when undoing $removal, keeps it when the undo is sent again, and starts at 0 done when the repeat is added again',
    async ({ clearDue }) => {
      const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
      const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
        'X-CSRF-Token',
        'orpc'
      );
      await client.post('/rpc/dayAndTime/save').send({
        json: {
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      });
      const create = await client
        .post('/rpc/tasks/create')
        .send({ json: { title: 'Antibiotics' } });
      const { id, steps } = create.body.json;
      const repeat = {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 3, completedCount: 0 },
      };
      const edit = { id, title: 'Antibiotics', steps: toStepRequests(steps) };
      await client.post('/rpc/tasks/update').send({
        json: { ...edit, due: { date: '2026-12-16', time: null }, repeat },
      });
      const completion = await client.post('/rpc/tasks/complete').send({ json: { id } });
      expect(completion.body.json.repeat.ends.completedCount).toBe(1);

      const due = { date: '2026-12-17', time: null };
      const editEventId = '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e';
      const removal = { ...edit, editEventId, due: clearDue ? null : due, repeat: null };
      const removed = await client.post('/rpc/tasks/update').send({ json: removal });
      expect(removed.body.json.task.repeat).toBeNull();

      const restore = { ...edit, editEventId, due, repeat, undoRepeatRemoval: true };
      const undone = await client.post('/rpc/tasks/update').send({ json: restore });
      expect(undone.status).toBe(200);
      expect(undone.body.json.task).toMatchObject({
        due,
        repeat: { ...repeat, ends: { ...repeat.ends, completedCount: 1 } },
      });
      expect(undone.body.json.editEventId).toBeNull();

      const retried = await client.post('/rpc/tasks/update').send({ json: restore });
      expect(retried.body.json.task.repeat.ends.completedCount).toBe(1);

      await client.post('/rpc/tasks/update').send({ json: removal });
      const added = await client.post('/rpc/tasks/update').send({
        json: { ...edit, editEventId, due, repeat: undone.body.json.task.repeat },
      });
      expect(added.body.json.task.repeat).toEqual(repeat);
    }
  );
});
