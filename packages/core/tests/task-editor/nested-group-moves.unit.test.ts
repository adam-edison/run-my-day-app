import { describe, expect, it } from 'vitest';

import { toStepInsertRows, toStepListRows } from '../../src/task-editor/step-list-rows.helpers';
import {
  isMoveAllowed,
  moveDraftItem,
  toDropPlace,
  toGroupDropPlace,
  toMovePlaces,
} from '../../src/task-editor/step-moves.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toPushUpDraft, toTreeText } from '../_fixtures/task-editor/push-up-draft';
import { toTaskDraft } from '../_fixtures/task-editor/task-draft';

describe('moving a group into and out of a group', () => {
  it('starts "Round" at round 3 of 8 in set 2 when it moves into "Set" at round 2 of 3', () => {
    const work = { ...toGroupedStep('Work', 'Round'), finishedRounds: 2 };
    const rest = { ...toGroupedStep('Set break', 'Set'), finishedRounds: 1 };
    const groups = [
      { key: 'Round', name: 'Round', loopCount: 8, position: 0 },
      { key: 'Set', name: 'Set', loopCount: 3, position: 1 },
    ];
    const draft = toTaskDraft([work, rest], groups);

    const inside = moveDraftItem(draft, 'Round', { groupKey: 'Set', index: 0 });
    const outside = moveDraftItem(inside, 'Round', { groupKey: null, index: 0 });

    expect(toTreeText(inside)).toBe('Set (Round (Work), Set break)');
    expect(inside.steps[0]).toMatchObject({ finishedOuterRounds: 1, finishedRounds: 2 });
    expect(toTreeText(outside)).toBe('Round (Work), Set (Set break)');
    expect(outside.steps[0]).toMatchObject({ finishedOuterRounds: undefined, finishedRounds: 2 });
  });

  it('leaves "Set" in its place, empty, when its only group moves out', () => {
    const { groups, steps } = toPushUpDraft();
    const draft = toTaskDraft(
      steps.filter(step => step.key !== 'Rest'),
      groups
    );

    const moved = moveDraftItem(draft, 'Rep', { groupKey: null, index: 1 });

    expect(toTreeText(moved)).toBe('Set (), Rep (Down, Up), Stretch');
    expect(moved.groups[0]).toMatchObject({ name: 'Set', loopCount: 3 });
  });

  it('starts a step at the set and the rep of the inner group it joins', () => {
    const { groups, steps } = toPushUpDraft();
    const played = steps.map(step =>
      step.groupId === 'Rep' ? { ...step, finishedOuterRounds: 1, finishedRounds: 3 } : step
    );
    const draft = toTaskDraft(played, groups);

    const moved = moveDraftItem(draft, 'Stretch', { groupKey: 'Rep', index: 2 });

    expect(moved.steps[2]).toMatchObject({
      key: 'Stretch',
      groupId: 'Rep',
      finishedOuterRounds: 1,
      finishedRounds: 3,
    });
  });

  it('refuses a move that makes a third level, and a group into itself', () => {
    const { groups, steps } = toPushUpDraft();
    const core = { key: 'Core', name: 'Core', loopCount: 2, position: 4 };
    const draft = toTaskDraft([...steps, toGroupedStep('Plank', 'Core')], [...groups, core]);

    expect(isMoveAllowed(draft, 'Core', { groupKey: 'Set', index: 0 })).toBe(true);
    expect(isMoveAllowed(draft, 'Core', { groupKey: 'Rep', index: 0 })).toBe(false);
    expect(isMoveAllowed(draft, 'Set', { groupKey: 'Core', index: 0 })).toBe(false);
    expect(moveDraftItem(draft, 'Set', { groupKey: 'Core', index: 0 })).toBe(draft);
    expect(moveDraftItem(draft, 'Set', { groupKey: 'Set', index: 0 })).toBe(draft);
  });

  it('moves "Stretch" up into "Set" and past "Rest" into "Rep", one place at a time', () => {
    const openGroupKeys = ['Set', 'Rep'];
    const places = [];
    let draft = toPushUpDraft();

    for (let press = 0; press < 5; press += 1) {
      const { up } = toMovePlaces(draft, { key: 'Stretch', openGroupKeys });
      draft = up === null ? draft : moveDraftItem(draft, 'Stretch', up);
      places.push(toTreeText(draft));
    }

    expect(places).toEqual([
      'Set (Rep (Down, Up), Rest, Stretch)',
      'Set (Rep (Down, Up), Stretch, Rest)',
      'Set (Rep (Down, Up, Stretch), Rest)',
      'Set (Rep (Down, Stretch, Up), Rest)',
      'Set (Rep (Stretch, Down, Up), Rest)',
    ]);
  });

  it('moves a group with a group past an open group instead of into it', () => {
    const { groups, steps } = toPushUpDraft();
    const core = { key: 'Core', name: 'Core', loopCount: 2, position: 4 };
    const draft = toTaskDraft([...steps, toGroupedStep('Plank', 'Core')], [...groups, core]);

    const { up } = toMovePlaces(draft, { key: 'Core', openGroupKeys: ['Set', 'Rep', 'Core'] });
    const { down } = toMovePlaces(draft, { key: 'Set', openGroupKeys: ['Set', 'Rep', 'Core'] });

    expect(up).toEqual({ groupKey: null, index: 1 });
    expect(down).toEqual({ groupKey: null, index: 1 });
  });

  it('drops a row at the level of the rows around it', () => {
    const draft = toPushUpDraft();
    const inRep = ['Set', 'Rep', 'Down', 'Stretch', 'Up', 'Rep:end', 'Rest', 'Set:end'];
    const inSet = ['Set', 'Rep', 'Down', 'Up', 'Rep:end', 'Stretch', 'Rest', 'Set:end'];

    expect(toDropPlace(draft, 'Stretch', inRep)).toEqual({ groupKey: 'Rep', index: 1 });
    expect(toDropPlace(draft, 'Stretch', inSet)).toEqual({ groupKey: 'Set', index: 1 });
    expect(toGroupDropPlace(draft, 'Stretch', { groupKey: 'Rep', isOpen: true })).toEqual({
      groupKey: 'Rep',
      index: 0,
    });
    expect(toGroupDropPlace(draft, 'Stretch', { groupKey: 'Rep', isOpen: false })).toEqual({
      groupKey: 'Rep',
      index: 2,
    });
  });
});

describe('the rows of nested groups', () => {
  it('gives each row the groups around it, and each group its own end', () => {
    const rows = toStepListRows(toPushUpDraft(), ['Set', 'Rep']);

    expect(rows.map(row => [row.key, row.outerGroupKeys])).toEqual([
      ['Set', []],
      ['Rep', ['Set']],
      ['Down', ['Set', 'Rep']],
      ['Up', ['Set', 'Rep']],
      ['Rep:end', ['Set']],
      ['Rest', ['Set']],
      ['Set:end', []],
      ['Stretch', []],
    ]);
  });

  it('hides everything inside a collapsed group', () => {
    const draft = toPushUpDraft();

    expect(toStepListRows(draft, ['Rep']).map(row => row.key)).toEqual(['Set', 'Stretch']);
    expect(toStepListRows(draft, ['Set']).map(row => row.key)).toEqual([
      'Set',
      'Rep',
      'Rest',
      'Set:end',
      'Stretch',
    ]);
  });

  it('names the place of each gap inside and outside both groups', () => {
    const labels = toStepInsertRows(toPushUpDraft(), ['Set', 'Rep']).flatMap(row =>
      row.type === 'gap' ? [row.label] : []
    );

    expect(labels).toEqual([
      'Insert before the group Set',
      'Insert in the group Set before the group Rep',
      'Insert in the group Rep before Down',
      'Insert in the group Rep before Up',
      'Insert at the end of the group Rep',
      'Insert in the group Set before Rest',
      'Insert at the end of the group Set',
      'Insert before Stretch',
      'Insert at the end',
    ]);
  });
});
