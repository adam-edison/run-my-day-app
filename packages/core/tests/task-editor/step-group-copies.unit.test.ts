import { describe, expect, it } from 'vitest';

import {
  addStepItem,
  isGroupingAllowed,
  deleteSelectedDrafts,
  groupStepDrafts,
  ungroupDrafts,
} from '../../src/task-editor/step-group-draft.helpers';
import {
  isPasteAllowed,
  pasteItems,
  toCopiedItems,
} from '../../src/task-editor/step-paste.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toKeyMaker, toOutline, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const round = { key: 'round', name: 'Round', loopCount: 8, position: 0 };

describe('copying and pasting a group', () => {
  it('pastes "Round", in round 3 of 8, at the end as a new group with no finished rounds', () => {
    const work = { ...toGroupedStep('Work', 'round'), finishedRounds: 2, timeSpentSeconds: 40 };
    const rest = { ...toGroupedStep('Rest', 'round'), finishedRounds: 2, timeSpentSeconds: 20 };
    const draft = toTaskDraft([work, rest, toGroupedStep('Set break', null)], [round]);

    const pasted = pasteItems(draft, {
      position: { type: 'end' },
      copiedItems: toCopiedItems(draft, ['round']),
      toKey: toKeyMaker('new'),
    });

    expect(toOutline(pasted)).toEqual([
      'Round: Work',
      'Round: Rest',
      'Set break',
      'Round: Work',
      'Round: Rest',
    ]);
    expect(pasted.groups).toEqual([round, { ...round, key: 'new-0', position: 3 }]);
    expect(pasted.steps.map(step => [step.key, step.groupId, step.finishedRounds])).toEqual([
      ['Work', 'round', 2],
      ['Rest', 'round', 2],
      ['Set break', null, 0],
      ['new-1', 'new-0', 0],
      ['new-2', 'new-0', 0],
    ]);
  });

  it('pastes an empty group as a new empty group', () => {
    const draft = toTaskDraft([toGroupedStep('Set break', null)], [round]);

    const pasted = pasteItems(draft, {
      position: { type: 'end' },
      copiedItems: toCopiedItems(draft, ['round']),
      toKey: toKeyMaker('new'),
    });

    expect(toOutline(pasted)).toEqual(['Round: empty', 'Set break', 'Round: empty']);
  });

  it('pastes a group next to a step inside a group', () => {
    const draft = toTaskDraft([toGroupedStep('Work', 'round')], [round]);
    const copied = toCopiedItems(draft, ['round']);

    expect(isPasteAllowed(draft, copied, { type: 'after', key: 'Work' })).toBe(true);
    expect(isPasteAllowed(draft, copied, { type: 'after', key: 'round' })).toBe(true);
  });

  it('joins the group of the step it is pasted next to, and no group at the end', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);
    const copiedItems = toCopiedItems(draft, ['Set break']);
    const toKey = toKeyMaker('new');

    const inside = pasteItems(draft, {
      position: { type: 'after', key: 'Work' },
      copiedItems,
      toKey,
    });
    const atEnd = pasteItems(draft, { position: { type: 'end' }, copiedItems, toKey });

    expect(toOutline(inside)).toEqual(['Round: Work', 'Round: Set break', 'Set break']);
    expect(toOutline(atEnd)).toEqual(['Round: Work', 'Set break', 'Set break']);
  });
});

describe('making, filling, and removing groups', () => {
  it('names each new group with the next free number and keeps two groups with one name', () => {
    const first = groupStepDrafts(
      toTaskDraft([toGroupedStep('Rest', null), toGroupedStep('Work', null)]),
      ['Rest'],
      'g1'
    );
    const second = groupStepDrafts(first, ['Work'], 'g2');

    expect(toOutline(second)).toEqual(['Group 1: Rest', 'Group 2: Work']);
  });

  it('groups steps and groups that are next to each other in the same place', () => {
    const steps = [
      toGroupedStep('Warm up', null),
      toGroupedStep('Work', 'round'),
      toGroupedStep('Rest', null),
      toGroupedStep('Set break', null),
    ];
    const draft = toTaskDraft(steps, [{ ...round, position: 1 }]);

    expect(isGroupingAllowed(draft, ['Rest', 'Set break'])).toBe(true);
    expect(isGroupingAllowed(draft, ['Warm up', 'Rest'])).toBe(false);
    expect(isGroupingAllowed(draft, ['Work'])).toBe(true);
    expect(isGroupingAllowed(draft, ['round', 'Rest'])).toBe(true);
    expect(isGroupingAllowed(draft, ['Work', 'Rest'])).toBe(false);
  });

  it('inserts a step just inside and just outside each edge of a group', () => {
    const draft = toTaskDraft([toGroupedStep('Work', 'round')], [round]);
    const places = [
      { groupKey: null, index: 0 },
      { groupKey: 'round', index: 0 },
      { groupKey: 'round', index: 1 },
      { groupKey: null, index: 1 },
    ];

    expect(
      places.map(place =>
        toOutline(
          addStepItem(
            draft,
            { type: 'step', key: 'new', title: 'New', estimateSeconds: 300, loopCount: 1 },
            place
          )
        )
      )
    ).toEqual([
      ['New', 'Round: Work'],
      ['Round: New', 'Round: Work'],
      ['Round: Work', 'Round: New'],
      ['Round: Work', 'New'],
    ]);
  });

  it('fills an empty group between two steps and leaves it in the same place', () => {
    const steps = [toGroupedStep('Warm up', null), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [{ ...round, position: 1 }]);

    const filled = addStepItem(
      draft,
      { type: 'step', key: 'new', title: 'New', estimateSeconds: 300, loopCount: 1 },
      { groupKey: 'round', index: 0 }
    );

    expect(toOutline(filled)).toEqual(['Warm up', 'Round: New', 'Set break']);
  });

  it('keeps the steps of an ungrouped group in place without their finished rounds', () => {
    const work = { ...toGroupedStep('Work', 'round'), finishedRounds: 2, timeSpentSeconds: 40 };
    const draft = toTaskDraft([work, toGroupedStep('Set break', null)], [round]);

    const ungrouped = ungroupDrafts(draft, ['round']);

    expect(toOutline(ungrouped)).toEqual(['Work', 'Set break']);
    expect(ungrouped.steps[0]).toEqual(toGroupedStep('Work', null));
  });

  it('deletes a group with its steps, and keeps a group that loses its last step', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);

    expect(toOutline(deleteSelectedDrafts(draft, ['round']))).toEqual(['Set break']);
    expect(toOutline(deleteSelectedDrafts(draft, ['Work']))).toEqual(['Round: empty', 'Set break']);
  });

  it('refuses to delete every step of a task', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);

    expect(deleteSelectedDrafts(draft, ['round', 'Set break'])).toBe(draft);
  });
});
