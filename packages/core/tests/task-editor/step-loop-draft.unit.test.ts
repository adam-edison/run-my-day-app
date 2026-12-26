import { describe, expect, it } from 'vitest';

import { appendLoopCountDigit, toLoopCount } from '../../src/task-editor/loop-count-entry.helpers';
import { changeStepLoopCountDraft, toStepRequests } from '../../src/task-editor/step-draft.helpers';
import { addStepItem } from '../../src/task-editor/step-group-draft.helpers';
import { pasteItems } from '../../src/task-editor/step-paste.helpers';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';

describe('step loops in the task editor', () => {
  it('adds the step Plank with its 3 loops', () => {
    const added = addStepItem(
      toTaskDraft([]),
      { type: 'step', key: 'plank', title: 'Plank', estimateSeconds: 60, loopCount: 3 },
      null
    ).steps;

    expect(added).toEqual([
      {
        key: 'plank',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });

  it('changes only the loop count of the chosen step', () => {
    const steps = [
      {
        key: 'push-ups',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(changeStepLoopCountDraft(steps, 'push-ups', 3)).toEqual([
      {
        key: 'push-ups',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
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

  it('keeps the loop counts of pasted steps', () => {
    const steps = [
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const copied = [
      {
        key: 'plank',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 12,
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const pasted = pasteItems(toTaskDraft(steps), {
      position: { type: 'end' },
      copiedItems: toPlainItems(copied),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted).toEqual([
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'pasted-0',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 12,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });

  it('sends the loop count of each step in a save', () => {
    const steps = [
      {
        key: 'plank',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(toStepRequests(steps)).toEqual([
      {
        id: 'plank',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
      },
    ]);
  });
});

describe('loop count entry by digits', () => {
  it('takes at most 3 digits, so 9, 9, 9, 9 reads 999', () => {
    const digits = ['9', '9', '9', '9'].reduce(appendLoopCountDigit, '');

    expect(digits).toBe('999');
    expect(toLoopCount(digits)).toBe(999);
  });

  it('ignores a leading 0 and reads no digits as 0 loops', () => {
    const digits = appendLoopCountDigit('', '0');

    expect(digits).toBe('');
    expect(toLoopCount(digits)).toBe(0);
  });

  it('reads 1 then 2 as 12 loops', () => {
    expect(toLoopCount(appendLoopCountDigit('1', '2'))).toBe(12);
  });
});
