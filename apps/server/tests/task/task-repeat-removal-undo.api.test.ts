import { describe, expect, it } from 'vitest';

import { completeAntibioticsOnce } from '../_fixtures/task/repeat-removal';

const repeat = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'afterCount', count: 3, completedCount: 0 },
};

const endless = { ...repeat, ends: { type: 'never' } };

describe('removing a repeat after one completion', () => {
  it.each([
    { removal: 'removing the repeat', clearDue: false },
    { removal: 'clearing the due date', clearDue: true },
  ])(
    'brings back 1 done when undoing $removal, keeps it when the undo is sent again, and starts at 0 done when the repeat is added again',
    async ({ clearDue }) => {
      const { client, edit } = await completeAntibioticsOnce(repeat);
      const due = { date: '2026-12-17', time: null, isOptional: false };
      const editEventId = '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e';
      const removal = { ...edit, editEventId, due: clearDue ? null : due, repeat: null };
      const removed = await client.post('/rpc/tasks/update').send({ json: removal });
      expect(removed.body.json.task.repeat).toBeNull();

      const counted = { ...repeat, ends: { ...repeat.ends, completedCount: 1 } };
      const restore = { ...edit, editEventId, due, repeat: counted, undoRepeatRemoval: true };
      const undone = await client.post('/rpc/tasks/update').send({ json: restore });
      expect(undone.status).toBe(200);
      expect(undone.body.json.task).toMatchObject({ due, repeat: counted });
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

describe('undoing a repeat removal after other repeat edits in one visit', () => {
  it.each([
    {
      edits: 'the end changed to Endless and back to 3 times',
      before: [endless, repeat],
      sentCount: 0,
      restoredCount: 0,
    },
    {
      edits: 'a first removal undone, then the end changed to Endless and back to 3 times',
      before: [null, { ...repeat, ends: { ...repeat.ends, completedCount: 1 } }, endless, repeat],
      sentCount: 0,
      restoredCount: 0,
    },
    {
      edits: 'a plain removal, even when the editor sends 2 done',
      before: [],
      sentCount: 2,
      restoredCount: 1,
    },
  ])(
    'brings back $restoredCount done after $edits',
    async ({ before, sentCount, restoredCount }) => {
      const { client, edit } = await completeAntibioticsOnce(repeat);
      const due = { date: '2026-12-17', time: null, isOptional: false };
      const editEventId = '8a2b4c6d-1e3f-4a5b-9c7d-0e1f2a3b4c5d';
      for (const edited of before) {
        const undoRepeatRemoval = edited === null ? {} : { undoRepeatRemoval: true };
        await client.post('/rpc/tasks/update').send({
          json: { ...edit, editEventId, due, repeat: edited, ...undoRepeatRemoval },
        });
      }
      await client.post('/rpc/tasks/update').send({
        json: { ...edit, editEventId, due, repeat: null },
      });

      const sent = { ...repeat, ends: { ...repeat.ends, completedCount: sentCount } };
      const undone = await client.post('/rpc/tasks/update').send({
        json: { ...edit, editEventId, due, repeat: sent, undoRepeatRemoval: true },
      });

      expect(undone.body.json.task.repeat.ends.completedCount).toBe(restoredCount);
    }
  );

  it('brings back 0 done when a repeat added and removed in a later visit is undone', async () => {
    const { client, edit } = await completeAntibioticsOnce(repeat);
    const due = { date: '2026-12-17', time: null, isOptional: false };
    await client.post('/rpc/tasks/update').send({
      json: { ...edit, editEventId: '1b3d5f7a-9c2e-4d6f-8a0b-2c4e6a8b0d1f', due, repeat: null },
    });
    const laterVisit = '6e8f0a2b-4c6d-4e8f-9a1b-3c5d7e9f1a2b';
    await client.post('/rpc/tasks/update').send({
      json: { ...edit, editEventId: laterVisit, due, repeat },
    });
    await client.post('/rpc/tasks/update').send({
      json: { ...edit, editEventId: laterVisit, due, repeat: null },
    });

    const undone = await client.post('/rpc/tasks/update').send({
      json: { ...edit, editEventId: laterVisit, due, repeat, undoRepeatRemoval: true },
    });

    expect(undone.body.json.task.repeat.ends.completedCount).toBe(0);
  });

  it('brings back 1 done when another device completes the task between the end changes and the removal', async () => {
    const { client, edit } = await completeAntibioticsOnce(repeat);
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const editEventId = '4d6f8a0b-2c4e-4f6a-8b0d-1e3f5a7b9c2d';
    await client
      .post('/rpc/tasks/update')
      .send({ json: { ...edit, editEventId, due, repeat: endless } });
    await client.post('/rpc/tasks/update').send({ json: { ...edit, editEventId, due, repeat } });
    const completion = await client.post('/rpc/tasks/complete').send({ json: { id: edit.id } });
    expect(completion.body.json.repeat.ends.completedCount).toBe(1);
    const nextDue = completion.body.json.due;
    await client.post('/rpc/tasks/update').send({
      json: { ...edit, editEventId, due: nextDue, repeat: null },
    });

    const undone = await client.post('/rpc/tasks/update').send({
      json: { ...edit, editEventId, due: nextDue, repeat, undoRepeatRemoval: true },
    });

    expect(undone.body.json.task.repeat.ends.completedCount).toBe(1);
  });
});
