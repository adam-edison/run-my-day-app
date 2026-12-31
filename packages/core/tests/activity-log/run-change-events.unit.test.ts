import { describe, expect, it } from 'vitest';

import {
  toEventsOfRun,
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '../../src/activity-log/task-events.helpers';
import { toTaskOf } from '../_fixtures/routine-run/run-by-hand';

const RUN_ID = '6b1f0c52-3d1e-4a55-9a57-2f0c6f1d7e10';

describe('the changes that a run causes in the activity log', () => {
  it('name the run "Morning" when it completes "Water plants" and moves the due date from Mar 3 to Mar 4', () => {
    const due = { date: '2027-03-03', time: null, isOptional: false };
    const before = toTaskOf('Water plants', [{ title: 'Water plants' }], { due });
    const [step] = before.steps;
    const done = {
      ...before,
      status: 'done' as const,
      steps: [{ ...step!, status: 'done' as const }],
    };
    const moved = { ...done, due: { ...due, date: '2027-03-04' } };
    const occurredAt = '2027-03-03T07:10:00.000Z';
    const events = [
      ...toStatusChangedEvents(before, done, occurredAt),
      ...toTaskEditedEvents(done, moved, occurredAt),
    ];

    const taskEvents = toEventsOfRun(events, RUN_ID).filter(({ itemType }) => itemType === 'task');

    expect(taskEvents).toEqual([
      {
        occurredAt,
        itemType: 'task',
        itemId: before.id,
        eventType: 'statusChanged',
        runId: RUN_ID,
        changes: { status: { old: 'ready', new: 'done' } },
      },
      {
        occurredAt,
        itemType: 'task',
        itemId: before.id,
        eventType: 'edited',
        runId: RUN_ID,
        changes: { due: { old: due, new: { ...due, date: '2027-03-04' } } },
      },
    ]);
  });
});
