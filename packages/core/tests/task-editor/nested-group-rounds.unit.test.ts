import { describe, expect, it } from 'vitest';

import { toTaskDraft } from '../../src/task-editor/task-draft-changes.helpers';
import { ungroupDrafts } from '../../src/task-editor/step-group-draft.helpers';
import { moveDraftItem } from '../../src/task-editor/step-moves.helpers';
import { toTexts } from '../_fixtures/routine-run/tabata';
import { toTaskPlan } from '../_fixtures/routine-run/task-plan';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { saveEdit } from '../_fixtures/task-editor/saved-edit';

const workId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const restId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const breakId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e03';
const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e04';
const setId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e07';
const roundId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e08';
const coreId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e09';

const tabataGroups = [
  { id: setId, name: 'Set', loopCount: 3, position: 0 },
  { id: roundId, name: 'Round', loopCount: 8, position: 0, parentGroupId: setId },
];

describe('the next run after a group moves into or out of a group', () => {
  it('plays "Round" from round 3 of 8 once through, and from set 2, round 3 after it moves back', () => {
    const task = toTwoDeviceTask(
      'Tabata',
      [
        {
          ...toTwoDeviceStep(workId, 'Work', roundId),
          finishedOuterRounds: 1,
          finishedRounds: 2,
        },
        {
          ...toTwoDeviceStep(restId, 'Rest', roundId),
          finishedOuterRounds: 1,
          finishedRounds: 2,
        },
        { ...toTwoDeviceStep(breakId, 'Set break', setId), finishedRounds: 1 },
      ],
      tabataGroups
    );

    const outside = saveEdit(task, draft =>
      moveDraftItem(draft, roundId, { groupKey: null, index: 0 })
    );
    const inside = saveEdit(outside, draft =>
      moveDraftItem(draft, roundId, { groupKey: setId, index: 0 })
    );

    const outsideTexts = toTexts(toTaskPlan(outside).steps);
    expect(outsideTexts.filter(text => !text.startsWith('Set break'))).toEqual([
      'Work 3/8',
      'Rest 3/8',
      'Work 4/8',
      'Rest 4/8',
      'Work 5/8',
      'Rest 5/8',
      'Work 6/8',
      'Rest 6/8',
      'Work 7/8',
      'Rest 7/8',
      'Work 8/8',
      'Rest 8/8',
    ]);
    expect(toTexts(toTaskPlan(inside).steps).slice(0, 2)).toEqual(['Work 2/3 3/8', 'Rest 2/3 3/8']);
  });

  it('plays only "Rest" of round 8 after a stop there, when "Round" leaves "Set" or "Set" is ungrouped', () => {
    const task = toTwoDeviceTask(
      'Tabata',
      [
        { ...toTwoDeviceStep(workId, 'Work', roundId), finishedOuterRounds: 2 },
        {
          ...toTwoDeviceStep(restId, 'Rest', roundId),
          finishedOuterRounds: 1,
          finishedRounds: 7,
        },
        { ...toTwoDeviceStep(breakId, 'Set break', setId), finishedRounds: 1 },
      ],
      tabataGroups
    );

    const moved = saveEdit(task, draft =>
      moveDraftItem(draft, roundId, { groupKey: null, index: 0 })
    );
    const ungrouped = saveEdit(task, draft => ungroupDrafts(draft, [setId]));

    expect(toTexts(toTaskPlan(task).steps)[0]).toBe('Rest 2/3 8/8');
    expect(toTexts(toTaskPlan(moved).steps)).toEqual([
      'Rest 8/8',
      'Set break 2/3',
      'Set break 3/3',
    ]);
    expect(toTexts(toTaskPlan(ungrouped).steps)).toEqual(['Rest 8/8', 'Set break']);
  });

  it('continues at "Rest" of round 8 after "Round" moves to another group and back', () => {
    const task = toTwoDeviceTask(
      'Tabata',
      [
        { ...toTwoDeviceStep(workId, 'Work', roundId), finishedOuterRounds: 2 },
        {
          ...toTwoDeviceStep(restId, 'Rest', roundId),
          finishedOuterRounds: 1,
          finishedRounds: 7,
        },
        { ...toTwoDeviceStep(breakId, 'Set break', setId), finishedRounds: 1 },
        toTwoDeviceStep(plankId, 'Plank', coreId),
      ],
      [...tabataGroups, { id: coreId, name: 'Core', loopCount: 2, position: 3 }]
    );

    const inCore = saveEdit(task, draft =>
      moveDraftItem(draft, roundId, { groupKey: coreId, index: 0 })
    );
    const inSet = saveEdit(inCore, draft =>
      moveDraftItem(draft, roundId, { groupKey: setId, index: 0 })
    );

    const coreTexts = toTexts(toTaskPlan(inCore).steps).filter(
      text => !text.startsWith('Set break')
    );
    expect(coreTexts.slice(0, 3)).toEqual(['Rest 1/2 8/8', 'Plank 1/2', 'Work 2/2 1/8']);
    expect(toTexts(toTaskPlan(inSet).steps).slice(0, 3)).toEqual([
      'Rest 2/3 8/8',
      'Set break 2/3',
      'Work 3/3 1/8',
    ]);
  });

  it('brings back set 2, round 8 when the move out of "Set" is undone', () => {
    const task = toTwoDeviceTask(
      'Tabata',
      [
        { ...toTwoDeviceStep(workId, 'Work', roundId), finishedOuterRounds: 2 },
        {
          ...toTwoDeviceStep(restId, 'Rest', roundId),
          finishedOuterRounds: 1,
          finishedRounds: 7,
        },
        { ...toTwoDeviceStep(breakId, 'Set break', setId), finishedRounds: 1 },
      ],
      tabataGroups
    );

    const moved = saveEdit(task, draft =>
      moveDraftItem(draft, roundId, { groupKey: null, index: 0 })
    );
    const undone = saveEdit(moved, () => toTaskDraft(task));

    expect(undone.steps).toEqual(task.steps);
    expect(undone.groups).toEqual(task.groups);
  });
});
