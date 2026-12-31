import { describe, expect, it } from 'vitest';

import { toGroupDeleteMessage } from '../../src/task-editor/step-group-delete-message.helpers';
import {
  addStepItem,
  deleteSelectedDrafts,
  groupStepDrafts,
  isGroupingAllowed,
  isGroupPlaceAllowed,
  ungroupDrafts,
} from '../../src/task-editor/step-group-draft.helpers';
import {
  isPasteAllowed,
  pasteItems,
  toCopiedItems,
} from '../../src/task-editor/step-paste.helpers';
import { toggleStepKey } from '../../src/task-editor/step-selection.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toPushUpDraft, toTreeText } from '../_fixtures/task-editor/push-up-draft';
import { toKeyMaker, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const round = { key: 'Round', name: 'Round', loopCount: 8, position: 0 };
const core = { key: 'Core', name: 'Core', loopCount: 2, position: 1 };

describe('grouping steps and groups', () => {
  it('puts a group and the step next to it into a new group', () => {
    const steps = [toGroupedStep('Down', 'Round'), toGroupedStep('Rest', null)];
    const draft = toTaskDraft(steps, [round]);

    const grouped = groupStepDrafts(draft, ['Round', 'Down', 'Rest'], 'new');

    expect(toTreeText(grouped)).toBe('Group 1 (Round (Down), Rest)');
  });

  it('puts two steps of a group into a new group inside it', () => {
    const steps = ['Down', 'Up', 'Rest'].map(title => toGroupedStep(title, 'Round'));
    const draft = toTaskDraft(steps, [round]);

    expect(toTreeText(groupStepDrafts(draft, ['Down', 'Up'], 'new'))).toBe(
      'Round (Group 1 (Down, Up), Rest)'
    );
  });

  it('refuses a third level, from the inside and from the outside', () => {
    const draft = toPushUpDraft();

    expect(isGroupingAllowed(draft, ['Down', 'Up'])).toBe(false);
    expect(isGroupingAllowed(draft, ['Set', 'Stretch'])).toBe(false);
    expect(groupStepDrafts(draft, ['Set', 'Stretch'], 'new')).toBe(draft);
  });

  it('starts at the round of the outer group when a step of it goes into a new group', () => {
    const down = { ...toGroupedStep('Down', 'Round'), finishedRounds: 2 };
    const draft = toTaskDraft([down], [round]);

    const [step] = groupStepDrafts(draft, ['Down'], 'new').steps;

    expect(step).toMatchObject({ finishedOuterRounds: 2, finishedRounds: 0, groupId: 'new' });
  });
});

describe('ungrouping and deleting nested groups', () => {
  it('keeps the inner group when the outer one is ungrouped, and the outer one when the inner is', () => {
    const draft = toPushUpDraft();

    expect(toTreeText(ungroupDrafts(draft, ['Set']))).toBe('Rep (Down, Up), Rest, Stretch');
    expect(toTreeText(ungroupDrafts(draft, ['Rep']))).toBe('Set (Down, Up, Rest), Stretch');
  });

  it('deletes everything inside the outer group, and counts every step in the question', () => {
    const draft = toPushUpDraft();
    const selectedKeys = ['Set', 'Rep', 'Down', 'Up', 'Rest'];

    expect(toGroupDeleteMessage(draft.groups, draft.steps, selectedKeys)).toBe(
      'Delete the group "Set" and its 3 steps?'
    );
    expect(toTreeText(deleteSelectedDrafts(draft, selectedKeys))).toBe('Stretch');
  });
});

describe('deleting the group that holds every step', () => {
  it('refuses to delete the outer group', () => {
    const { groups, steps } = toPushUpDraft();
    const draft = toTaskDraft(
      steps.filter(step => step.groupId !== null),
      groups
    );

    expect(deleteSelectedDrafts(draft, ['Set', 'Rep', 'Down', 'Up', 'Rest'])).toBe(draft);
  });
});

describe('pasting a group', () => {
  it('pastes a copied group inside a group, with new keys', () => {
    const steps = [toGroupedStep('Plank', 'Core'), toGroupedStep('Down', 'Round')];
    const draft = toTaskDraft(steps, [round, core]);

    const pasted = pasteItems(draft, {
      position: { type: 'after', key: 'Plank' },
      copiedItems: toCopiedItems(draft, ['Round', 'Down']),
      toKey: toKeyMaker('new'),
    });

    expect(toTreeText(pasted)).toBe('Core (Plank, Round (Down)), Round (Down)');
    expect(new Set(pasted.steps.map(step => step.key)).size).toBe(3);
  });

  it('refuses a group in an inner group, and a group with a group in any group', () => {
    const draft = toPushUpDraft();
    const rep = toCopiedItems(draft, ['Rep']);
    const set = toCopiedItems(draft, ['Set']);

    expect(isPasteAllowed(draft, rep, { type: 'after', key: 'Rest' })).toBe(true);
    expect(isPasteAllowed(draft, rep, { type: 'after', key: 'Down' })).toBe(false);
    expect(isPasteAllowed(draft, set, { type: 'after', key: 'Rest' })).toBe(false);
    expect(isPasteAllowed(draft, set, { type: 'end' })).toBe(true);
  });
});

describe('adding a group', () => {
  it('adds an empty group inside a group, and refuses one inside an inner group', () => {
    const draft = toPushUpDraft();
    const added = { type: 'group' as const, key: 'new', name: 'Warm-up', loopCount: 2 };

    expect(isGroupPlaceAllowed(draft, { groupKey: 'Set', index: 1 })).toBe(true);
    expect(isGroupPlaceAllowed(draft, { groupKey: 'Rep', index: 1 })).toBe(false);
    expect(toTreeText(addStepItem(draft, added, { groupKey: 'Set', index: 1 }))).toBe(
      'Set (Rep (Down, Up), Warm-up (), Rest), Stretch'
    );
    expect(addStepItem(draft, added, { groupKey: 'Rep', index: 1 })).toBe(draft);
  });
});

describe('selecting nested groups', () => {
  it('ticks everything inside a pressed group, and unticks its groups with a step', () => {
    const draft = toPushUpDraft();

    const selected = toggleStepKey(draft, [], 'Set');
    const withoutDown = toggleStepKey(draft, selected, 'Down');

    expect(selected).toEqual(['Set', 'Rep', 'Down', 'Up', 'Rest']);
    expect(withoutDown).toEqual(['Up', 'Rest']);
    expect(toggleStepKey(draft, selected, 'Set')).toEqual([]);
  });
});
