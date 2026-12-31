import { describe, expect, it } from 'vitest';

import { applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

describe('postpone count of a task with a time zone', () => {
  it('goes up when only the time zone changes and the task moves to a later day here', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
      postponeCount: 1,
    });
    const due = { date: '2026-12-23', time: '01:00', isOptional: false };
    const inNewYork = toZoneMoment('America/New_York', '2026-12-22T14:00:00.000Z');

    const moved = applyTaskSave(
      task,
      { id: task.id, due, postponeChange: 1, editEventId: null },
      inNewYork
    );

    expect(moved).toMatchObject({ type: 'changed', task: { due, postponeCount: 2 } });
  });

  it('goes up once when two devices move the task to the same day here at different times', () => {
    const due = { date: '2026-12-22', time: '20:00', timeZone: 'Asia/Tokyo', isOptional: false };
    const task = toCleanKitchen({ due });
    const change = { id: task.id, postponeChange: 1 as const, editEventId: null };
    const inNewYork = toZoneMoment('America/New_York', '2026-12-22T14:00:00.000Z');

    const phone = applyTaskSave(
      task,
      { ...change, due: { ...due, date: '2026-12-23', time: '23:00' } },
      inNewYork
    );
    const laptop = applyTaskSave(
      phone.type === 'changed' ? phone.task : task,
      { ...change, due: { ...due, date: '2026-12-24', time: '01:00' } },
      inNewYork
    );

    expect(phone).toMatchObject({ type: 'changed', task: { postponeCount: 1 } });
    expect(laptop).toMatchObject({ type: 'changed', task: { postponeCount: 1 } });
  });
});
