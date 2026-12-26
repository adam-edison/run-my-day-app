import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { addStepItem } from '../../src/task-editor/step-group-draft.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toOutline, toTaskDraft } from '../_fixtures/task-editor/task-draft';

describe('inserting a step draft', () => {
  it('inserts the step Rinse between two steps, with wait for done off', () => {
    const steps: StepDraft[] = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 2,
        waitForDone: true,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(
      addStepItem(
        toTaskDraft(steps),
        { type: 'step', key: 'new-1', title: 'Rinse', estimateSeconds: 300, loopCount: 1 },
        { groupKey: null, index: 1 }
      ).steps
    ).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'new-1',
        title: 'Rinse',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 2,
        waitForDone: true,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });

  it('inserts the step Soak before the first step', () => {
    const steps: StepDraft[] = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(
      addStepItem(
        toTaskDraft(steps),
        { type: 'step', key: 'new-1', title: 'Soak', estimateSeconds: 300, loopCount: 1 },
        { groupKey: null, index: 0 }
      ).steps
    ).toEqual([
      {
        key: 'new-1',
        title: 'Soak',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });
});

describe('inserting a step group', () => {
  it('inserts the empty group Round with 8 loops between two steps', () => {
    const draft = toTaskDraft([toGroupedStep('Warm up', null), toGroupedStep('Set break', null)]);
    const added = { type: 'group' as const, key: 'round', name: 'Round', loopCount: 8 };

    const inserted = addStepItem(draft, added, { groupKey: null, index: 1 });

    expect(toOutline(inserted)).toEqual(['Warm up', 'Round: empty', 'Set break']);
    expect(inserted.groups).toEqual([{ key: 'round', name: 'Round', loopCount: 8, position: 1 }]);
  });

  it('adds the empty group Round after the last step when no place is given', () => {
    const draft = toTaskDraft([toGroupedStep('Warm up', null)]);
    const added = { type: 'group' as const, key: 'round', name: 'Round', loopCount: 1 };

    expect(toOutline(addStepItem(draft, added, null))).toEqual(['Warm up', 'Round: empty']);
  });
});

describe('inserting a step into a started group', () => {
  it('starts Shake at the end of Round with the 1 round that Rest has finished', () => {
    const work = { ...toGroupedStep('Work', 'round'), finishedRounds: 1 };
    const rest = { ...toGroupedStep('Rest', 'round'), finishedRounds: 1 };
    const round = { key: 'round', name: 'Round', loopCount: 3, position: 0 };
    const draft = toTaskDraft([work, rest, toGroupedStep('Set break', null)], [round]);

    const inserted = addStepItem(
      draft,
      { type: 'step', key: 'new-1', title: 'Shake', estimateSeconds: 300, loopCount: 1 },
      { groupKey: 'round', index: 2 }
    );

    expect(toOutline(inserted)).toEqual([
      'Round: Work',
      'Round: Rest',
      'Round: Shake',
      'Set break',
    ]);
    expect(inserted.steps.map(step => step.finishedRounds)).toEqual([1, 1, 1, 0]);
  });
});
