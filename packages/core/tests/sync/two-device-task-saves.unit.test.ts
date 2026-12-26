import { describe, expect, it } from 'vitest';

import { applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import {
  saveMoment as moment,
  saveOnServer as save,
  toStepTitles as toTitles,
  toTwoDeviceStep as toStep,
  toTwoDeviceTask as toTask,
} from '../_fixtures/sync/two-device-task';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const countersId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e03';
const windowsId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e04';
const roomGroupId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e09';

const nothing = { added: [], changed: [], deletedIds: [] };

describe('saves of one task from two devices', () => {
  it('keeps a rename from one device and a due date from the other', () => {
    const task = toTask('Pay rent', [toStep(dishesId, 'Pay rent')]);
    const due = { date: '2026-12-18', time: null, isOptional: false };

    const renamed = save(task, { title: 'Pay March rent' });
    const both = save(renamed, { due });

    expect([both.title, both.due]).toEqual(['Pay March rent', due]);
  });

  it('keeps the value that arrives last when both devices rename the task', () => {
    const task = toTask('Pay rent', [toStep(dishesId, 'Pay rent')]);

    const first = save(task, { title: 'Pay March rent' });
    const last = save(first, { title: 'Pay the rent' });

    expect(last.title).toBe('Pay the rent');
  });

  it('keeps an added step from one device and a renamed step from the other', () => {
    const task = toTask('Clean kitchen', [toStep(dishesId, 'Dishes'), toStep(floorId, 'Floor')]);
    const counters = { id: countersId, title: 'Counters', estimateSeconds: 300 };

    const added = save(task, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, added: [counters] },
        order: { ids: [dishesId, floorId, countersId], isReordered: false },
      },
    });
    const both = save(added, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: floorId, title: 'Mop floor' }] },
      },
    });

    expect(toTitles(both)).toEqual(['Dishes', 'Mop floor', 'Counters']);
  });

  it('keeps a step deleted when the other device renames it', () => {
    const task = toTask('Clean kitchen', [toStep(dishesId, 'Dishes'), toStep(floorId, 'Floor')]);

    const deleted = save(task, {
      stepChanges: { groups: nothing, steps: { ...nothing, deletedIds: [floorId] } },
    });
    const both = save(deleted, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: floorId, title: 'Mop floor' }] },
      },
    });

    expect(toTitles(both)).toEqual(['Dishes']);
  });

  it('keeps an added step after the step above it when the other device reorders', () => {
    const task = toTask('Clean kitchen', [
      toStep(dishesId, 'Dishes'),
      toStep(floorId, 'Floor'),
      toStep(windowsId, 'Windows'),
    ]);
    const counters = { id: countersId, title: 'Counters', estimateSeconds: 300 };

    const added = save(task, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, added: [counters] },
        order: { ids: [dishesId, countersId, floorId, windowsId], isReordered: false },
      },
    });
    const both = save(added, {
      stepChanges: {
        groups: nothing,
        steps: nothing,
        order: { ids: [windowsId, floorId, dishesId], isReordered: true },
      },
    });

    expect(toTitles(both)).toEqual(['Windows', 'Floor', 'Dishes', 'Counters']);
  });

  it('keeps the order that arrives last when both devices reorder', () => {
    const task = toTask('Clean kitchen', [
      toStep(dishesId, 'Dishes'),
      toStep(floorId, 'Floor'),
      toStep(windowsId, 'Windows'),
    ]);
    const first = save(task, {
      stepChanges: {
        groups: nothing,
        steps: nothing,
        order: { ids: [windowsId, dishesId, floorId], isReordered: true },
      },
    });
    const last = save(first, {
      stepChanges: {
        groups: nothing,
        steps: nothing,
        order: { ids: [floorId, dishesId, windowsId], isReordered: true },
      },
    });

    expect(toTitles(last)).toEqual(['Floor', 'Dishes', 'Windows']);
  });

  it('keeps a step that one device adds to a group that the other device deletes', () => {
    const group = { id: roomGroupId, name: 'Room', loopCount: 2, position: 1 };
    const task = toTask(
      'Clean kitchen',
      [toStep(dishesId, 'Dishes'), toStep(floorId, 'Floor', roomGroupId)],
      [group]
    );
    const counters = {
      id: countersId,
      title: 'Counters',
      estimateSeconds: 300,
      groupId: roomGroupId,
    };

    const deleted = save(task, {
      stepChanges: {
        groups: { ...nothing, deletedIds: [roomGroupId] },
        steps: { ...nothing, deletedIds: [floorId] },
      },
    });
    const both = save(deleted, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, added: [counters] },
        order: { ids: [dishesId, roomGroupId, floorId, countersId], isReordered: false },
      },
    });

    expect(both.groups).toEqual([]);
    expect(both.steps.map(step => [step.title, step.groupId])).toEqual([
      ['Dishes', null],
      ['Counters', null],
    ]);
  });

  it('refuses to delete the last step after the other device deleted the rest', () => {
    const task = toTask('Clean kitchen', [toStep(dishesId, 'Dishes')]);

    const result = applyTaskSave(
      task,
      {
        id: task.id,
        editEventId: null,
        stepChanges: { groups: nothing, steps: { ...nothing, deletedIds: [dishesId] } },
      },
      moment
    );

    expect(result).toEqual({ type: 'rejected', rejection: 'lastStepDeleted' });
  });

  it('refuses a repeat after the other device removed the due date', () => {
    const task = toTask('Pay rent', [toStep(dishesId, 'Pay rent')]);
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };

    const result = applyTaskSave(task, { id: task.id, editEventId: null, repeat }, moment);

    expect(result).toEqual({ type: 'rejected', rejection: 'repeatDoesNotFit' });
  });
});
