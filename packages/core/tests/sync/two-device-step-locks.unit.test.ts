import { describe, expect, it } from 'vitest';

import { applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import {
  saveMoment,
  saveOnServer,
  toTwoDeviceStep,
  toTwoDeviceTask,
} from '../_fixtures/sync/two-device-task';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const roomGroupId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e09';

const nothing = { added: [], changed: [], deletedIds: [] };

describe('saves of a step group and of a done step from two devices', () => {
  it('keeps a step group deleted when the other device changes its loops', () => {
    const group = { id: roomGroupId, name: 'Room', loopCount: 2, position: 1 };
    const steps = [
      toTwoDeviceStep(dishesId, 'Dishes'),
      toTwoDeviceStep(floorId, 'Floor', roomGroupId),
    ];
    const task = toTwoDeviceTask('Clean kitchen', steps, [group]);

    const deleted = saveOnServer(task, {
      stepChanges: {
        groups: { ...nothing, deletedIds: [roomGroupId] },
        steps: { ...nothing, deletedIds: [floorId] },
      },
    });
    const both = saveOnServer(deleted, {
      stepChanges: {
        groups: { ...nothing, changed: [{ id: roomGroupId, loopCount: 5 }] },
        steps: nothing,
      },
    });

    expect(both.groups).toEqual([]);
    expect(both.steps.map(step => step.title)).toEqual(['Dishes']);
  });

  it('refuses the rename of a step that the other device marked done', () => {
    const dishes = { ...toTwoDeviceStep(dishesId, 'Dishes'), status: 'done' as const };
    const task = toTwoDeviceTask('Clean kitchen', [dishes, toTwoDeviceStep(floorId, 'Floor')]);

    const result = applyTaskSave(
      task,
      {
        id: task.id,
        editEventId: null,
        stepChanges: {
          groups: nothing,
          steps: { ...nothing, changed: [{ id: dishesId, title: 'Wash dishes' }] },
        },
      },
      saveMoment
    );

    expect(result).toEqual({ type: 'rejected', rejection: 'doneStepLocked' });
  });
});
