import { describe, expect, it } from 'vitest';

import { appendLoopCountDigit, toLoopCount } from '../../src/task-editor/loop-count-entry.helpers';
import {
  addStepDraft,
  changeStepLoopCountDraft,
  pasteStepDrafts,
  toStepRequests,
} from '../../src/task-editor/step-draft.helpers';

describe('step loops in the task editor', () => {
  it('gives an added step 1 loop', () => {
    const added = addStepDraft([], 'plank');

    expect(added).toEqual([
      {
        key: 'plank',
        title: 'Step 1',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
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
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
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
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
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
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'end' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
      {
        key: 'pasted-0',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 12,
        waitForDone: false,
        groupId: null,
        status: 'ready',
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
