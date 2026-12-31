import { describe, expect, it } from 'vitest';

import {
  activityEventSchema,
  mergeTaskEditedChanges,
  toExtraCompletionEvents,
  toStepsFinishedEvents,
  toTaskEditedEvents,
  toUndoneEventIds,
} from '../../src/activity-log/activity-log';
import { isLockedTaskEdited } from '../../src/task/task';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';

const sitId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const due = { date: '2026-12-19', time: null, isOptional: false };
const occurredAt = '2026-12-18T19:20:00.000Z';

describe('the activity log of extra completions', () => {
  it('records one event with the due date in place of the Done and the Ready status of the task', () => {
    const before = { ...toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]), due };
    const doneStep = { ...toTwoDeviceStep(sitId, 'Sit'), status: 'done' as const };
    const completed = {
      ...before,
      status: 'done' as const,
      steps: [{ ...doneStep, timeSpentSeconds: 600 }],
    };
    const completionEvents = toStepsFinishedEvents(before, completed, occurredAt);

    const events = toExtraCompletionEvents(
      completionEvents,
      { completed, restarted: before },
      occurredAt
    );

    expect(events.at(-1)).toEqual({
      occurredAt,
      itemType: 'task',
      itemId: before.id,
      eventType: 'extraCompletion',
      changes: { due },
    });
    expect(events.slice(0, -1)).toMatchObject([
      {
        itemType: 'step',
        itemId: sitId,
        changes: { status: { old: 'ready', new: 'done' }, timeSpentSeconds: { new: 600 } },
      },
      { itemType: 'step', itemId: sitId, changes: { status: { old: 'done', new: 'ready' } } },
    ]);
  });

  it('accepts the event of a task without a due date, and refuses one without its due date field', () => {
    const event = {
      id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
      occurredAt,
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'extraCompletion',
    };

    expect(activityEventSchema.safeParse({ ...event, changes: { due: null } }).success).toBe(true);
    expect(activityEventSchema.safeParse({ ...event, changes: {} }).success).toBe(false);
  });

  it('removes the events of the undone extra completion, and keeps the one of an hour before', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const extra = {
      itemType: 'task' as const,
      itemId: taskId,
      eventType: 'extraCompletion' as const,
      changes: { due },
    };
    const events = [
      {
        ...extra,
        id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
        occurredAt: '2026-12-18T18:20:00.000Z',
      },
      {
        id: '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
        occurredAt,
        itemType: 'step' as const,
        itemId: sitId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
      { ...extra, id: '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5a', occurredAt },
    ];

    const undone = toUndoneEventIds(events, {
      occurredAt,
      changedStepIds: [],
      isTaskChange: true,
      isReopened: false,
    });

    expect(undone).toEqual([
      '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
      '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5a',
    ]);
  });
});

describe('the "Extra completions" setting of a task', () => {
  it('records turning the setting on as one edit, and nothing for a missing setting that is off', () => {
    const before = toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]);

    const turnedOff = toTaskEditedEvents(
      before,
      { ...before, extraCompletions: false },
      occurredAt
    );
    const turnedOn = toTaskEditedEvents(before, { ...before, extraCompletions: true }, occurredAt);

    expect(turnedOff).toEqual([]);
    expect(turnedOn).toEqual([
      {
        occurredAt,
        itemType: 'task',
        itemId: before.id,
        eventType: 'edited',
        changes: { extraCompletions: { old: false, new: true } },
      },
    ]);
  });

  it('drops the setting from an editing session that turns it on and off again', () => {
    const earlier = {
      title: { old: 'Sit', new: 'Meditate' },
      extraCompletions: { old: false, new: true },
    };

    const merged = mergeTaskEditedChanges(earlier, {
      extraCompletions: { old: true, new: false },
    });

    expect(merged).toEqual({ title: { old: 'Sit', new: 'Meditate' } });
  });

  it('locks the setting of a Done task, and counts a missing setting as off', () => {
    const task = {
      ...toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]),
      status: 'done' as const,
    };

    expect(isLockedTaskEdited(task, { ...task, extraCompletions: true })).toBe(true);
    expect(isLockedTaskEdited(task, { ...task, extraCompletions: false })).toBe(false);
  });
});
