import { describe, expect, it } from 'vitest';

import { applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import { parseWholeTaskRequest } from '../../src/task/task';
import {
  saveMoment,
  saveOnServer,
  toTwoDeviceStep,
  toTwoDeviceTask,
} from '../_fixtures/sync/two-device-task';

const downId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const restId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e03';
const repId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e07';
const setId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e08';
const coreId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e09';
const nothing = { added: [], changed: [], deletedIds: [] };

describe('saves of nested groups from two devices', () => {
  it('refuses the second save when both together make a third level', () => {
    const task = toTwoDeviceTask(
      'Push-up workout',
      [
        toTwoDeviceStep(downId, 'Down', repId),
        toTwoDeviceStep(restId, 'Rest', setId),
        toTwoDeviceStep(plankId, 'Plank', coreId),
      ],
      [
        { id: repId, name: 'Rep', loopCount: 10, position: 0 },
        { id: setId, name: 'Set', loopCount: 3, position: 1 },
        { id: coreId, name: 'Core', loopCount: 2, position: 2 },
      ]
    );

    const nested = saveOnServer(task, {
      stepChanges: {
        groups: { ...nothing, changed: [{ id: repId, parentGroupId: setId }] },
        steps: nothing,
      },
    });
    const second = {
      id: task.id,
      editEventId: null,
      stepChanges: {
        groups: { ...nothing, changed: [{ id: setId, parentGroupId: coreId }] },
        steps: nothing,
      },
    };

    expect(nested.groups.find(group => group.id === repId)?.parentGroupId).toBe(setId);
    expect(parseWholeTaskRequest(nested, second).error?.issues[0]?.message).toBe(
      'A group inside a group cannot hold another group.'
    );
    expect(applyTaskSave(nested, second, saveMoment).type).not.toBe('changed');
  });
});
