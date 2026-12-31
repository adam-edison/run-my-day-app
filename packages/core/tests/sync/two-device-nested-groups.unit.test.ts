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
  it('keeps "Rep" in "Set" when a rename says nothing about the outer group', () => {
    const task = toTwoDeviceTask(
      'Push-up workout',
      [toTwoDeviceStep(downId, 'Down', repId), toTwoDeviceStep(restId, 'Rest', setId)],
      [
        { id: setId, name: 'Set', loopCount: 3, position: 0 },
        { id: repId, name: 'Rep', loopCount: 10, position: 0, parentGroupId: setId },
      ]
    );

    const renamed = saveOnServer(task, {
      stepChanges: {
        groups: { ...nothing, changed: [{ id: repId, name: 'Push-up' }] },
        steps: nothing,
      },
    });

    expect(renamed.groups).toEqual([
      { id: setId, name: 'Set', loopCount: 3, position: 0 },
      { id: repId, name: 'Push-up', loopCount: 10, position: 0, parentGroupId: setId },
    ]);
  });

  it('keeps "Rep" in "Set" when a save with every step says nothing about the outer group', () => {
    const task = toTwoDeviceTask(
      'Push-up workout',
      [toTwoDeviceStep(downId, 'Down', repId), toTwoDeviceStep(restId, 'Rest', setId)],
      [
        { id: setId, name: 'Set', loopCount: 3, position: 0 },
        { id: repId, name: 'Rep', loopCount: 10, position: 0, parentGroupId: setId },
      ]
    );

    const renamed = saveOnServer(task, {
      groups: [
        { id: setId, name: 'Set', loopCount: 3, position: 0 },
        { id: repId, name: 'Push-up', loopCount: 10, position: 0 },
      ],
      steps: [
        { id: downId, title: 'Down', estimateSeconds: 300, groupId: repId },
        { id: restId, title: 'Rest', estimateSeconds: 300, groupId: setId },
      ],
    });

    expect(renamed.groups).toEqual([
      { id: setId, name: 'Set', loopCount: 3, position: 0 },
      { id: repId, name: 'Push-up', loopCount: 10, position: 0, parentGroupId: setId },
    ]);
  });

  it('sets a done task back to Ready when "Set" ends with the empty group "Rep" before "Core"', () => {
    const steps = [
      toTwoDeviceStep(restId, 'Rest', setId),
      toTwoDeviceStep(plankId, 'Plank', coreId),
    ].map(step => ({ ...step, status: 'done' as const }));
    const task = toTwoDeviceTask('Push-up workout', steps, [
      { id: setId, name: 'Set', loopCount: 3, position: 0 },
      { id: coreId, name: 'Core', loopCount: 2, position: 1 },
      { id: repId, name: 'Rep', loopCount: 10, position: 1, parentGroupId: setId },
    ]);

    const reopened = saveOnServer({ ...task, status: 'done' }, { status: 'ready' });

    expect(reopened.status).toBe('ready');
    expect(reopened.groups).toHaveLength(3);
  });

  it('removes both groups when one device deletes "Set" and the other renames "Rep"', () => {
    const task = toTwoDeviceTask(
      'Push-up workout',
      [
        toTwoDeviceStep(downId, 'Down', repId),
        toTwoDeviceStep(restId, 'Rest', setId),
        toTwoDeviceStep(plankId, 'Plank'),
      ],
      [
        { id: setId, name: 'Set', loopCount: 3, position: 0 },
        { id: repId, name: 'Rep', loopCount: 10, position: 0, parentGroupId: setId },
      ]
    );

    const deleted = saveOnServer(task, {
      stepChanges: {
        groups: { ...nothing, deletedIds: [setId, repId] },
        steps: { ...nothing, deletedIds: [downId, restId] },
      },
    });
    const renamed = {
      id: task.id,
      editEventId: null,
      stepChanges: {
        groups: { ...nothing, changed: [{ id: repId, name: 'Push-up' }] },
        steps: nothing,
      },
    };
    const result = applyTaskSave(deleted, renamed, saveMoment);
    const final = result.type === 'changed' ? result.task : deleted;

    expect(final.groups).toEqual([]);
    expect(final.steps.map(step => step.title)).toEqual(['Plank']);
  });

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
